// Tests port every case from Cyphrme/Path's path_test.go.  Run with `npm test`
// or `node --test`.
'use strict'

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

import {
	Populated,
	Populate,
	PathCut,
	NewPathParts,
	PathPartsJSON,
	JSONNames,
} from './path.js'

/**
pretty is Go's PrintPretty (coz.MarshalPretty, 4 space indent).
@param   {import('./path.js').PathParts} p
@returns {string}
 */
function pretty(p) {
	return JSON.stringify(PathPartsJSON(p), null, 4)
}

// Go: ExamplePopulated_file
test("Populated file", async (t) => {
	const cases = [
		["", {
			"full": ""
		}],
		["/", {
			"full": "/"
		}],
		["app", {
			"full": "app",
			"file": "app",
			"file_base": "app"
		}],
		["/app", {
			"full": "/app",
			"dir": "/",
			"file": "app",
			"file_base": "app"
		}],
		["app.js", {
			"full": "app.js",
			"file": "app.js",
			"file_base": "app",
			"ext": ".js",
			"ext_base": ".js"
		}],
		["app.min.js", {
			"full": "app.min.js",
			"file": "app.min.js",
			"file_base": "app",
			"ext": ".min.js",
			"ext_base": ".js"
		}],
		["e/app.min.js", {
			"full": "e/app.min.js",
			"dir": "e/",
			"file": "app.min.js",
			"file_base": "app",
			"ext": ".min.js",
			"ext_base": ".js"
		}],
		["/a/e/app.min.js", {
			"full": "/a/e/app.min.js",
			"dir": "/a/e/",
			"file": "app.min.js",
			"file_base": "app",
			"ext": ".min.js",
			"ext_base": ".js"
		}],
		["../a/e/app.min.js", {
			"full": "../a/e/app.min.js",
			"dir": "../a/e/",
			"file": "app.min.js",
			"file_base": "app",
			"ext": ".min.js",
			"ext_base": ".js"
		}],
	]
	for (const [in_, want] of cases) {
		await t.test(JSON.stringify(in_), () => {
			assert.equal(pretty(Populated(in_)), JSON.stringify(want, null, 4))
		})
	}
})

// Go: ExamplePopulated_uri.  `origin`, `post_origin`, and `uri_base` are JS
// additions (TODO in Go) and are not in Go's expected output.
test("Populated URI", async (t) => {
	const cases = [
		["", {
			"full": ""
		}],
		["https://cyphr.me/coze", {
			"full": "https://cyphr.me/coze",
			"dir": "https://cyphr.me/",
			"file": "coze",
			"file_base": "coze",
			"origin": "https://cyphr.me",
			"post_origin": "/coze",
			"uri_base": "https://cyphr.me/coze",
			"scheme": "https",
			"authority": "cyphr.me",
			"host": "cyphr.me",
			"uri_path": "/coze"
		}],
		["https://cyphr.me/assets/img/cyphrme_long.png", {
			"full": "https://cyphr.me/assets/img/cyphrme_long.png",
			"dir": "https://cyphr.me/assets/img/",
			"file": "cyphrme_long.png",
			"file_base": "cyphrme_long",
			"ext": ".png",
			"ext_base": ".png",
			"origin": "https://cyphr.me",
			"post_origin": "/assets/img/cyphrme_long.png",
			"uri_base": "https://cyphr.me/assets/img/cyphrme_long.png",
			"scheme": "https",
			"authority": "cyphr.me",
			"host": "cyphr.me",
			"uri_path": "/assets/img/cyphrme_long.png"
		}],
		["https://localhost:8081/", {
			"full": "https://localhost:8081/",
			"dir": "https://",
			"file": "localhost:8081",
			"file_base": "localhost:8081",
			"origin": "https://localhost:8081",
			"uri_base": "https://localhost:8081",
			"scheme": "https",
			"authority": "localhost:8081",
			"host": "localhost",
			"port": ":8081"
		}],
		["https://localhost:8081", {
			"full": "https://localhost:8081",
			"dir": "https://",
			"file": "localhost:8081",
			"file_base": "localhost:8081",
			"origin": "https://localhost:8081",
			"uri_base": "https://localhost:8081",
			"scheme": "https",
			"authority": "localhost:8081",
			"host": "localhost",
			"port": ":8081"
		}],
		["sftp://example.com/joe/bob/file.txt", {
			"full": "sftp://example.com/joe/bob/file.txt",
			"dir": "sftp://example.com/joe/bob/",
			"file": "file.txt",
			"file_base": "file",
			"ext": ".txt",
			"ext_base": ".txt",
			"origin": "sftp://example.com",
			"post_origin": "/joe/bob/file.txt",
			"uri_base": "sftp://example.com/joe/bob/file.txt",
			"scheme": "sftp",
			"authority": "example.com",
			"host": "example.com",
			"uri_path": "/joe/bob/file.txt"
		}],
	]
	for (const [in_, want] of cases) {
		await t.test(JSON.stringify(in_), () => {
			assert.equal(pretty(Populated(in_)), JSON.stringify(want, null, 4))
		})
	}
})

// Go: ExamplePathCut
test("PathCut", async (t) => {
	const cases = [
		["app", "", "app"],
		["..subdir/test_5~fv=wwjNHrIw.js", "..subdir/", "test_5~fv=wwjNHrIw.js"],
		["sftp://example.com/joe/bob/file.txt", "sftp://example.com/joe/bob/", "file.txt"],
		["https://cyphr.me/coze", "https://cyphr.me/", "coze"],
		["https://cyphr.me/assets/img/cyphrme_long.png", "https://cyphr.me/assets/img/", "cyphrme_long.png"],
		["https://localhost:8081/", "https://", "localhost:8081"],
		["https://localhost:8081", "https://", "localhost:8081"],
	]
	for (const [in_, dir, file] of cases) {
		await t.test(JSON.stringify(in_), () => {
			assert.deepEqual(PathCut(in_), [dir, file])
		})
	}
})

// README example (all URI parts).
test("README full URI example", () => {
	let p = Populated("https://cyphr.me:8081/bob/joe.txt?name=ferret#nose?name=bob")
	assert.equal(p.origin, "https://cyphr.me:8081")
	assert.equal(p.postOrigin, "/bob/joe.txt?name=ferret#nose?name=bob")
	assert.equal(p.uriBase, "https://cyphr.me:8081/bob/joe.txt")
	assert.equal(p.quag, "?name=ferret#nose?name=bob")
	assert.equal(p.scheme, "https")
	assert.equal(p.authority, "cyphr.me:8081")
	assert.equal(p.host, "cyphr.me")
	assert.equal(p.port, ":8081")
	assert.equal(p.uriPath, "/bob/joe.txt")
	assert.equal(p.query, "name=ferret")
	assert.equal(p.fragment, "nose?name=bob")
	assert.equal(p.anchor, "nose")
	assert.equal(p.fragmentQuery, "name=bob") // Go code omits "?"; README shows "?name=bob".
	assert.equal(p.dir, "https://cyphr.me:8081/bob/")
	assert.equal(p.file, "joe.txt")
})

test("URI file parts exclude query and fragment", () => {
	const cases = [
		// input, dir, file, fileBase, ext, extBase
		["https://cyphr.me:8081/bob/joe.txt?name=ferret#nose?name=bob",
			"https://cyphr.me:8081/bob/", "joe.txt", "joe", ".txt", ".txt"],
		["https://example.com?a=1", "https://", "example.com", "example", ".com", ".com"],
		["https://example.com/dir/#nose", "https://example.com/", "dir", "dir", "", ""],
		["https://example.com/a/b.txt?next=https://x.test/y/z",
			"https://example.com/a/", "b.txt", "b", ".txt", ".txt"],
		["https://example.com/a%3Fb%23c.txt#", "https://example.com/", "a%3Fb%23c.txt", "a%3Fb%23c", ".txt", ".txt"],
		// Plain paths and failed parses are unchanged.
		["dir/file.txt?x#y", "dir/", "file.txt?x#y", "file", ".txt?x#y", ".txt?x#y"],
		["https://example.com/a%zz?x", "https://example.com/", "a%zz?x", "a%zz?x", "", ""],
	]
	for (const [input, ...want] of cases) {
		const p = Populated(input)
		assert.deepEqual([p.dir, p.file, p.fileBase, p.ext, p.extBase], want, input)
	}
	assert.deepEqual(PathCut("https://example.com/a.txt?x"),
		["https://example.com/", "a.txt?x"])
})

// Golden vectors generated from the Go package (see testdata/go_golden.json).
test("Go golden vectors", async (t) => {
	const golden = JSON.parse(fs.readFileSync(new URL("./testdata/go_golden.json", import.meta.url), "utf8"))
	for (const want of golden.cases) {
		await t.test(JSON.stringify(want.full), () => {
			let got = PathPartsJSON(Populated(want.full))
			delete got.origin
			delete got.post_origin
			delete got.uri_base
			assert.equal(JSON.stringify(got), JSON.stringify(want))
		})
	}
})

test("Populate resets stale fields", () => {
	let p = Populated("https://example.com/a.min.js?x#y?z")
	p.full = "b"
	Populate(p)
	assert.deepEqual(p, Object.assign(NewPathParts("b"), { file: "b", fileBase: "b" }))
})

test("NewPathParts and JSONNames", () => {
	let p = NewPathParts()
	assert.deepEqual(Object.keys(p), Object.keys(JSONNames))
	for (const v of Object.values(p)) {
		assert.equal(v, "")
	}
	assert.deepEqual(PathPartsJSON(p), { full: "" })
})
