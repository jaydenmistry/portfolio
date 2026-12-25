// Command raft runs a five-node Raft cluster in the browser, for the demo on
// jmistry.com/work/kv-store.
//
// The consensus code is internal/raft from github.com/jaydenmistry/kvstore,
// unchanged. This package adds what a real deployment would supply around it:
// a network between the nodes, storage that survives a crash, and a client
// that retries its writes. Go only lets code inside the kvstore module import
// its internal packages, so scripts/build-raft-demo.sh copies these files into
// a checkout of that repository and builds them there.
package main

import (
	"fmt"
	"math/rand/v2"
	"strconv"

	"github.com/jaydenmistry/kvstore/internal/raft"
)

// Time is counted in ticks, and the page decides how long a tick lasts. The
// ratios are the usual ones for Raft (a message is much faster than an
// election timeout), only slowed down enough to watch.
const (
	clusterSize   = 5
	electionTick  = 36
	heartbeatTick = 10
	minDelay      = 4
	maxDelay      = 6
)

// logShown is how many of a node's newest writes the page draws.
const logShown = 8

// node is one member. A crash throws away raft, as a real crash loses memory,
// and keeps storage, which stands in for the disk.
type node struct {
	id      uint64
	raft    *raft.Raft // nil while the node is down
	storage *raft.MemoryStorage
	value   int    // latest value applied to this node's copy of the data
	commit  uint64 // kept across a crash, only so the page can still draw it
	state   raft.State
	term    uint64
}

// packet is a message on its way between two nodes.
type packet struct {
	id        int
	m         raft.Message
	sent, due int
}

// event is something worth telling the visitor about. The page turns these
// into sentences.
type event struct {
	id    int
	kind  string
	node  uint64
	term  uint64
	value int
	count int
}

// write is a client's request to set the value. The client keeps retrying
// until it sees the write committed.
type write struct {
	value  int
	leader uint64 // the node it was last sent to, 0 if not sent yet
	term   uint64
}

type cluster struct {
	now     int
	rng     *rand.Rand
	nodes   []*node
	packets []packet
	cut     map[uint64]bool // members of the minority side, empty if whole
	writes  []write
	events  []event
	// committed is the highest log index any node has applied, and history
	// the entry at each one. A second, different entry at an index would
	// mean Raft had broken its main promise.
	committed uint64
	history   map[uint64]raft.Entry
	votes     map[uint64]int // votes granted to each candidate this term

	packetID, eventID int
}

func newCluster(seed uint64) *cluster {
	c := &cluster{
		rng:     rand.New(rand.NewPCG(seed, 0x72616674)),
		cut:     map[uint64]bool{},
		history: map[uint64]raft.Entry{},
		votes:   map[uint64]int{},
	}
	for id := uint64(1); id <= clusterSize; id++ {
		n := &node{id: id, storage: raft.NewMemoryStorage()}
		c.nodes = append(c.nodes, n)
		c.start(n)
	}
	return c
}

// start boots a node from whatever its storage holds.
func (c *cluster) start(n *node) {
	peers := make([]uint64, clusterSize)
	for i := range peers {
		peers[i] = uint64(i + 1)
	}
	r, err := raft.New(raft.Config{
		ID:            n.id,
		Peers:         peers,
		ElectionTick:  electionTick,
		HeartbeatTick: heartbeatTick,
		CheckQuorum:   true,
		PreVote:       true,
		Storage:       n.storage,
		Transport:     sender{c, n.id},
		Rand:          rand.New(rand.NewPCG(c.rng.Uint64(), n.id)),
	})
	if err != nil {
		panic(err)
	}
	// The value is rebuilt by applying the log again, as it is on a real node.
	n.raft, n.value, n.commit = r, 0, 0
	st := r.Status()
	n.state, n.term = st.State, st.Term
}

// sender is the Transport Raft sends through.
type sender struct {
	c  *cluster
	id uint64
}

func (s sender) Send(m raft.Message) {
	m.From = s.id
	delay := minDelay + s.c.rng.IntN(maxDelay-minDelay+1)
	s.c.packetID++
	s.c.packets = append(s.c.packets, packet{id: s.c.packetID, m: m, sent: s.c.now, due: s.c.now + delay})
}

// reachable reports whether a message can get from one node to another.
func (c *cluster) reachable(from, to uint64) bool {
	return c.cut[from] == c.cut[to]
}

func (c *cluster) node(id uint64) *node {
	if id < 1 || id > clusterSize {
		return nil
	}
	return c.nodes[id-1]
}

// tick moves time forward by one step: messages that are due arrive, then
// every running node's clock advances.
func (c *cluster) tick() {
	c.now++
	var due, later []packet
	for _, p := range c.packets {
		if p.due <= c.now {
			due = append(due, p)
		} else {
			later = append(later, p)
		}
	}
	c.packets = later
	for _, p := range due {
		n := c.node(p.m.To)
		if n.raft == nil || !c.reachable(p.m.From, p.m.To) {
			continue
		}
		if p.m.Type == raft.MsgVoteResp && p.m.VoteGranted && p.m.Term == n.term {
			c.votes[n.id]++
		}
		must(n.raft.Step(p.m))
		c.observe(n)
	}
	for _, n := range c.nodes {
		if n.raft != nil {
			must(n.raft.Tick())
			c.observe(n)
		}
	}
	c.runClient()
}

// observe applies what a node has newly committed and reports role changes.
func (c *cluster) observe(n *node) {
	st := n.raft.Status()
	if st.State != n.state || st.Term != n.term {
		switch {
		case st.State == raft.PreCandidate && n.state != raft.PreCandidate:
			c.report(event{kind: "timeout", node: n.id, term: st.Term})
		case st.State == raft.Candidate:
			c.votes[n.id] = 1 // its own
			c.report(event{kind: "campaign", node: n.id, term: st.Term})
		case st.State == raft.Leader:
			c.report(event{kind: "elected", node: n.id, term: st.Term, count: max(c.votes[n.id], clusterSize/2+1)})
		case n.state == raft.Leader && st.Term == n.term:
			c.report(event{kind: "stepdown", node: n.id, term: st.Term})
		case n.state == raft.Leader:
			c.report(event{kind: "deposed", node: n.id, term: st.Term})
		}
		n.state, n.term = st.State, st.Term
	}
	n.commit = st.Commit
	for _, e := range n.raft.TakeCommitted() {
		if seen, ok := c.history[e.Index]; ok && (seen.Term != e.Term || string(seen.Data) != string(e.Data)) {
			panic(fmt.Sprintf("raft demo: two different entries committed at index %d", e.Index))
		}
		c.history[e.Index] = e
		v, isWrite := decode(e.Data)
		if isWrite {
			n.value = v
		}
		if e.Index <= c.committed {
			continue
		}
		c.committed = e.Index
		if isWrite && c.finish(v) {
			c.report(event{kind: "commit", node: n.id, value: v, count: c.copies(e)})
		}
	}
}

// copies counts the nodes that hold e in storage, running or not.
func (c *cluster) copies(e raft.Entry) int {
	count := 0
	for _, n := range c.nodes {
		if got, ok := n.entry(e.Index); ok && got.Term == e.Term {
			count++
		}
	}
	return count
}

func (n *node) entries() []raft.Entry {
	_, _, ents, err := n.storage.Load()
	must(err)
	return ents
}

// newestWrites returns the end of the log without the empty entries that new
// leaders add, oldest first.
func (n *node) newestWrites() []raft.Entry {
	var writes []raft.Entry
	for _, e := range n.entries() {
		if _, ok := decode(e.Data); ok {
			writes = append(writes, e)
		}
	}
	return writes[max(0, len(writes)-logShown):]
}

func (n *node) entry(index uint64) (raft.Entry, bool) {
	ents := n.entries()
	if index < 1 || index > uint64(len(ents)) {
		return raft.Entry{}, false
	}
	return ents[index-1], true
}

// leader returns the running leader with the highest term, or nil. Two can
// exist for a moment while the network is cut, and the older one can't commit.
func (c *cluster) leader() *node {
	var best *node
	for _, n := range c.nodes {
		if n.raft != nil && n.state == raft.Leader && (best == nil || n.term > best.term) {
			best = n
		}
	}
	return best
}

// runClient sends waiting writes to the leader, and sends a write again if
// leadership moved to a node that never got it.
func (c *cluster) runClient() {
	l := c.leader()
	if l == nil {
		return
	}
	for i := range c.writes {
		w := &c.writes[i]
		if w.leader == l.id && w.term == l.term {
			continue
		}
		if w.leader == 0 || !l.holds(w.value) {
			_, _, err := l.raft.Propose(encode(w.value))
			must(err)
			c.observe(l)
		}
		w.leader, w.term = l.id, l.term
	}
}

func (n *node) holds(value int) bool {
	for _, e := range n.entries() {
		if v, ok := decode(e.Data); ok && v == value {
			return true
		}
	}
	return false
}

// finish drops a committed write from the client's list.
func (c *cluster) finish(value int) bool {
	for i, w := range c.writes {
		if w.value == value {
			c.writes = append(c.writes[:i], c.writes[i+1:]...)
			return true
		}
	}
	return false
}

func (c *cluster) report(e event) {
	c.eventID++
	e.id = c.eventID
	c.events = append(c.events, e)
	if len(c.events) > 24 {
		c.events = c.events[len(c.events)-24:]
	}
}

// The calls the page makes.

func (c *cluster) write(value int) {
	waiting := 0
	if c.leader() == nil {
		waiting = 1
	}
	c.report(event{kind: "write", value: value, count: waiting})
	c.writes = append(c.writes, write{value: value})
}

func (c *cluster) crash(id uint64) {
	n := c.node(id)
	if n == nil || n.raft == nil {
		return
	}
	wasLeader := 0
	if n.state == raft.Leader {
		wasLeader = 1
	}
	n.raft, n.state = nil, raft.Follower
	c.report(event{kind: "crash", node: id, count: wasLeader})
}

func (c *cluster) restart(id uint64) {
	n := c.node(id)
	if n == nil || n.raft != nil {
		return
	}
	c.start(n)
	c.report(event{kind: "restart", node: id, term: n.term})
}

// isolate cuts the current leader and one other node off from the other three.
func (c *cluster) isolate() {
	l := c.leader()
	if l == nil || len(c.cut) > 0 {
		return
	}
	other := l.id%clusterSize + 1
	c.cut = map[uint64]bool{l.id: true, other: true}
	c.report(event{kind: "cut", node: l.id, value: int(other)})
}

func (c *cluster) heal() {
	if len(c.cut) == 0 {
		return
	}
	clear(c.cut)
	c.report(event{kind: "heal"})
}

func encode(value int) []byte { return strconv.AppendInt([]byte("x="), int64(value), 10) }

// decode reads a write. A new leader starts its term with an empty entry,
// which isn't one.
func decode(data []byte) (int, bool) {
	if len(data) < 3 || string(data[:2]) != "x=" {
		return 0, false
	}
	v, err := strconv.Atoi(string(data[2:]))
	return v, err == nil
}

func must(err error) {
	if err != nil {
		panic(err)
	}
}

// kinds groups Raft's messages the way the page draws them.
var kinds = map[raft.MessageType]string{
	raft.MsgApp:         "append",
	raft.MsgSnap:        "append",
	raft.MsgAppResp:     "reply",
	raft.MsgPreVote:     "vote",
	raft.MsgVote:        "vote",
	raft.MsgPreVoteResp: "reply",
	raft.MsgVoteResp:    "reply",
}

// appendJSON writes everything the page draws. It is written by hand because
// encoding/json would add a few hundred kilobytes to the download.
func (c *cluster) appendJSON(b []byte) []byte {
	num := func(key string, v int) {
		b = append(b, '"')
		b = append(b, key...)
		b = append(b, '"', ':')
		b = strconv.AppendInt(b, int64(v), 10)
	}
	str := func(key, v string) { // every v is one of our own plain words
		b = append(b, '"')
		b = append(b, key...)
		b = append(b, '"', ':', '"')
		b = append(b, v...)
		b = append(b, '"')
	}
	flag := func(key string, v bool) {
		b = append(b, '"')
		b = append(b, key...)
		b = append(b, '"', ':')
		b = strconv.AppendBool(b, v)
	}
	sep := func() { b = append(b, ',') }

	b = append(b, '{')
	num("now", c.now)
	sep()
	num("waiting", len(c.writes))
	b = append(b, `,"nodes":[`...)
	for i, n := range c.nodes {
		if i > 0 {
			sep()
		}
		b = append(b, '{')
		num("id", int(n.id))
		sep()
		flag("up", n.raft != nil)
		sep()
		flag("cut", c.cut[n.id])
		sep()
		str("state", n.state.String())
		sep()
		num("term", int(n.term))
		sep()
		num("value", n.value)
		b = append(b, `,"log":[`...)
		for j, e := range n.newestWrites() {
			if j > 0 {
				sep()
			}
			v, _ := decode(e.Data)
			b = append(b, '{')
			num("index", int(e.Index))
			sep()
			num("term", int(e.Term))
			sep()
			num("value", v)
			sep()
			flag("committed", e.Index <= n.commit)
			b = append(b, '}')
		}
		b = append(b, "]}"...)
	}
	b = append(b, `],"packets":[`...)
	for i, p := range c.packets {
		if i > 0 {
			sep()
		}
		b = append(b, '{')
		num("id", p.id)
		sep()
		num("from", int(p.m.From))
		sep()
		num("to", int(p.m.To))
		sep()
		str("kind", kinds[p.m.Type])
		sep()
		num("entries", len(p.m.Entries))
		sep()
		num("sent", p.sent)
		sep()
		num("due", p.due)
		sep()
		flag("lost", !c.reachable(p.m.From, p.m.To))
		b = append(b, '}')
	}
	b = append(b, `],"events":[`...)
	for i, e := range c.events {
		if i > 0 {
			sep()
		}
		b = append(b, '{')
		num("id", e.id)
		sep()
		str("kind", e.kind)
		sep()
		num("node", int(e.node))
		sep()
		num("term", int(e.term))
		sep()
		num("value", e.value)
		sep()
		num("count", e.count)
		b = append(b, '}')
	}
	return append(b, "]}"...)
}
