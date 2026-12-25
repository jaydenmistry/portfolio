//go:build js && wasm

package main

import "syscall/js"

// main publishes the cluster as globalThis.raftDemo and then waits, since the
// functions stop working once main returns. Each call answers with the whole
// state as JSON, so the page never sees half of a change.
func main() {
	c := newCluster(1)
	var buf []byte
	api := js.Global().Get("Object").New()
	expose := func(name string, f func(arg int)) {
		api.Set(name, js.FuncOf(func(_ js.Value, args []js.Value) any {
			arg := 0
			if len(args) > 0 {
				arg = args[0].Int()
			}
			f(arg)
			buf = c.appendJSON(buf[:0])
			return string(buf)
		}))
	}
	expose("reset", func(seed int) { c = newCluster(uint64(seed)) })
	expose("tick", func(int) { c.tick() })
	expose("write", func(value int) { c.write(value) })
	expose("crash", func(id int) { c.crash(uint64(id)) })
	expose("restart", func(id int) { c.restart(uint64(id)) })
	expose("isolate", func(int) { c.isolate() })
	expose("heal", func(int) { c.heal() })
	js.Global().Set("raftDemo", api)
	select {}
}
