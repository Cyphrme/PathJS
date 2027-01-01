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
	Normalize,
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
			"full": "/",
			"dir": "/"
		}],
		["app", {
			"full": "app",
			"post_dir": "app",
			"file": "app",
			"file_base": "app"
		}],
		["/app", {
			"full": "/app",
			"dir": "/",
			"post_dir": "app",
			"file": "app",
			"file_base": "app"
		}],
		["app.js", {
			"full": "app.js",
			"post_dir": "app.js",
			"file": "app.js",
			"file_base": "app",
			"ext": ".js",
			"ext_base": ".js"
		}],
		["app.min.js", {
			"full": "app.min.js",
			"post_dir": "app.min.js",
			"file": "app.min.js",
			"file_base": "app",
			"ext": ".min.js",
			"ext_base": ".js"
		}],
		["e/app.min.js", {
			"full": "e/app.min.js",
			"dir": "e/",
			"post_dir": "app.min.js",
			"file": "app.min.js",
			"file_base": "app",
			"ext": ".min.js",
			"ext_base": ".js"
		}],
		["/a/e/app.min.js", {
			"full": "/a/e/app.min.js",
			"dir": "/a/e/",
			"post_dir": "app.min.js",
			"file": "app.min.js",
			"file_base": "app",
			"ext": ".min.js",
			"ext_base": ".js"
		}],
		["../a/e/app.min.js", {
			"full": "../a/e/app.min.js",
			"dir": "../a/e/",
			"post_dir": "app.min.js",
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

// Go: ExamplePopulated_uri, including origin, post_origin, and uri_base.
test("Populated URI", async (t) => {
	const cases = [
		["", {
			"full": ""
		}],
		["https://cyphr.me/coze", {
			"full": "https://cyphr.me/coze",
			"dir": "https://cyphr.me/",
			"post_dir": "coze",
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
			"post_dir": "cyphrme_long.png",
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
			"dir": "https://localhost:8081/",
			"origin": "https://localhost:8081",
			"uri_base": "https://localhost:8081",
			"scheme": "https",
			"authority": "localhost:8081",
			"host": "localhost",
			"port": ":8081"
		}],
		["https://localhost:8081", {
			"full": "https://localhost:8081",
			"dir": "https://localhost:8081",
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
			"post_dir": "file.txt",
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
		["https://localhost:8081/", "https://localhost:8081/", ""],
		["https://localhost:8081", "https://localhost:8081", ""],
		["/", "/", ""],
		["dir/", "dir/", ""],
		["dir//", "dir//", ""],
	]
	for (const [in_, dir, file] of cases) {
		await t.test(JSON.stringify(in_), () => {
			assert.deepEqual(PathCut(in_), [dir, file])
		})
	}
})

// Shared golden vectors with Go (see testdata/populated_golden.json5).
test("Go golden vectors", async (t) => {
	const raw = fs.readFileSync(new URL("./testdata/populated_golden.json5", import.meta.url), "utf8")
	const cases = parseJSON5(raw)
	assert.ok(Array.isArray(cases) && cases.length > 0)
	const fromJSON = new Map(Object.entries(JSONNames).map(([js, json]) => [json, js]))
	for (const data of cases) {
		await t.test(JSON.stringify(data.full), () => {
			const want = NewPathParts("")
			for (const [key, value] of Object.entries(data)) {
				assert.ok(fromJSON.has(key), `unknown golden field ${key}`)
				want[fromJSON.get(key)] = value
			}
			const got = Populated(want.full)
			assert.deepEqual(got, want)
			assert.equal(got.dir + got.postDir, Normalize(got.full))
		})
	}
})

test("Failed URI parse and PathCut keep query and fragment", () => {
	const p = Populated("https://example.com/a%zz?x#y")
	assert.equal(p.file, "a%zz?x#y")
	assert.equal(p.scheme, "")
	assert.deepEqual(PathCut("https://example.com/a.txt?x"),
		["https://example.com/", "a.txt?x"])
})

test("Populate resets stale fields", () => {
	let p = Populated("https://example.com/a.min.js?x#y?z")
	p.full = "b"
	Populate(p)
	assert.deepEqual(p, Object.assign(NewPathParts("b"), { postDir: "b", file: "b", fileBase: "b" }))
})

// Go: TestNormalize
test("Normalize", () => {
	const cases = [
		["C:\\a\\b.txt", "C:/a/b.txt"],
		["c:/a\\b.txt", "c:/a/b.txt"],
		["\\\\server\\share\\file.txt", "//server/share/file.txt"],
		["C:\\", "C:/"],
		["", ""],
		["a\\b.txt", "a\\b.txt"],
		["\\dir\\file.txt", "\\dir\\file.txt"],
		["C:a\\b.txt", "C:a\\b.txt"],
		["\\\\server", "\\\\server"],
		["/unix/a\\b.txt", "/unix/a\\b.txt"],
		["https://example.com/a\\b?x=C:\\y", "https://example.com/a\\b?x=C:\\y"],
		["file:///C:\\a\\b.txt", "file:///C:\\a\\b.txt"],
	]
	for (const [in_, want] of cases) {
		assert.equal(Normalize(in_), want, JSON.stringify(in_))
	}
})

test("NewPathParts and JSONNames", () => {
	let p = NewPathParts()
	assert.deepEqual(Object.keys(p), Object.keys(JSONNames))
	for (const v of Object.values(p)) {
		assert.equal(v, "")
	}
	assert.deepEqual(PathPartsJSON(p), { full: "" })
})

/**
parseJSON5 parses the JSON5 subset used by testdata/populated_golden.json5:
JSON with line and block comments outside strings, and trailing commas.
@param   {string} s
@returns {any}
 */
function parseJSON5(s) {
	const tokens = (s.match(/"(?:\\[\s\S]|[^"\\])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\/|[\s\S]/g) ?? [])
		.filter(t => !t.startsWith("//") && !t.startsWith("/*"))
	const out = tokens.filter((t, i) => {
		if (t !== ",") return true
		for (let j = i + 1; j < tokens.length; j++) {
			if (/^\s+$/.test(tokens[j])) continue
			return tokens[j] !== "}" && tokens[j] !== "]"
		}
		return true
	})
	return JSON.parse(out.join(""))
}
