//go:build !js

package main

import (
	"encoding/json"
	"math/rand/v2"
	"testing"

	"github.com/jaydenmistry/kvstore/internal/raft"
)

func main() {} // the real one only builds for the browser

func (c *cluster) runUntil(t *testing.T, what string, ok func() bool) {
	t.Helper()
	for range 2000 {
		if ok() {
			return
		}
		c.tick()
	}
	t.Fatalf("still waiting after 2000 ticks: %s", what)
}

func (c *cluster) converged(value int) bool {
	for _, n := range c.nodes {
		if n.raft == nil || n.value != value {
			return false
		}
	}
	return true
}

func (c *cluster) count(kind string) int {
	total := 0
	for _, e := range c.events {
		if e.kind == kind {
			total++
		}
	}
	return total
}

func TestWriteReachesEveryNode(t *testing.T) {
	c := newCluster(1)
	c.write(7) // no leader yet, so the client has to wait and retry
	c.runUntil(t, "every node applies the write", func() bool { return c.converged(7) })
	if got := c.count("commit"); got != 1 {
		t.Fatalf("commit was reported %d times, want once", got)
	}
}

func TestCrashedLeaderIsReplacedAndCatchesUp(t *testing.T) {
	for seed := range uint64(50) {
		c := newCluster(seed)
		c.runUntil(t, "first leader", func() bool { return c.leader() != nil })
		old := c.leader()
		oldTerm := old.term
		c.crash(old.id)
		c.runUntil(t, "second leader", func() bool { return c.leader() != nil })
		if l := c.leader(); l.id == old.id || l.term <= oldTerm {
			t.Fatalf("seed %d: n%d leads in term %d after n%d crashed in term %d", seed, l.id, l.term, old.id, oldTerm)
		}
		c.write(1)
		c.runUntil(t, "commit with a node down", func() bool { return c.committed > 0 && len(c.writes) == 0 })
		if old.value != 0 {
			t.Fatalf("seed %d: the crashed node applied a write", seed)
		}
		c.restart(old.id)
		c.runUntil(t, "the restarted node catches up", func() bool { return c.converged(1) })
	}
}

func TestMinorityCannotCommit(t *testing.T) {
	for seed := range uint64(50) {
		c := newCluster(seed)
		c.runUntil(t, "first leader", func() bool { return c.leader() != nil })
		c.write(1)
		c.runUntil(t, "first write", func() bool { return c.converged(1) })
		old := c.leader()
		c.isolate()
		c.write(2) // the only leader is on the side of two
		c.runUntil(t, "the side of three elects a leader and commits", func() bool { return len(c.writes) == 0 })
		if l := c.leader(); c.cut[l.id] {
			t.Fatalf("seed %d: the write committed on the side of two", seed)
		}
		if old.value != 1 {
			t.Fatalf("seed %d: the old leader applied a write it couldn't commit", seed)
		}
		c.runUntil(t, "the old leader steps down", func() bool { return old.state != raft.Leader })
		c.heal()
		c.runUntil(t, "both sides agree again", func() bool { return c.converged(2) })
	}
}

func TestNothingCommitsWithoutAMajority(t *testing.T) {
	c := newCluster(3)
	c.runUntil(t, "first leader", func() bool { return c.leader() != nil })
	for _, id := range []uint64{c.leader().id, c.leader().id%5 + 1, (c.leader().id+1)%5 + 1} {
		c.crash(id)
	}
	c.write(1)
	for range 1000 {
		c.tick()
	}
	if len(c.writes) != 1 {
		t.Fatal("a write committed on two of five nodes")
	}
	for id := uint64(1); id <= clusterSize; id++ {
		c.restart(id)
	}
	c.runUntil(t, "the write commits once a majority is back", func() bool { return c.converged(1) })
}

// Whatever a visitor clicks, no two nodes may ever apply different entries
// (observe panics if they do), and every write must land once things settle.
func TestRandomClicks(t *testing.T) {
	for seed := range uint64(300) {
		rng := rand.New(rand.NewPCG(seed, 1))
		c := newCluster(seed)
		value := 0
		for range 40 {
			switch rng.IntN(6) {
			case 0:
				c.crash(rng.Uint64N(clusterSize) + 1)
			case 1:
				c.restart(rng.Uint64N(clusterSize) + 1)
			case 2:
				c.isolate()
			case 3:
				c.heal()
			default:
				value++
				c.write(value)
			}
			for range rng.IntN(60) {
				c.tick()
			}
		}
		c.heal()
		for id := uint64(1); id <= clusterSize; id++ {
			c.restart(id)
		}
		c.runUntil(t, "every write commits", func() bool { return len(c.writes) == 0 })
		c.runUntil(t, "every node agrees", func() bool {
			for _, n := range c.nodes {
				if n.commit != c.committed || n.value != c.nodes[0].value {
					return false
				}
			}
			return true
		})
	}
}

func TestStateIsValidJSON(t *testing.T) {
	c := newCluster(1)
	c.write(1)
	for i := range 400 {
		if i == 200 {
			c.isolate()
		}
		if i == 260 {
			c.crash(2)
		}
		c.tick()
		var state struct {
			Nodes   []struct{ Log []struct{ Index int } }
			Packets []struct{ Kind string }
			Events  []struct{ Kind string }
		}
		if err := json.Unmarshal(c.appendJSON(nil), &state); err != nil {
			t.Fatalf("tick %d: %v", i, err)
		}
		if len(state.Nodes) != clusterSize {
			t.Fatalf("tick %d: %d nodes", i, len(state.Nodes))
		}
		for _, p := range state.Packets {
			if p.Kind == "" {
				t.Fatalf("tick %d: a message type has no kind", i)
			}
		}
	}
}
