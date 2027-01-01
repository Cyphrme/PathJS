// PathJS enumerates path parts, including files and URI's.  JavaScript port of
// the Go package https://github.com/Cyphrme/Path.  See README.
'use strict'

export {
	Populated,
	Populate,
	PathCut,
	Normalize,
	NewPathParts,
	PathPartsJSON,
	JSONNames,
}

/**
PathParts holds the enumerated parts of a path.  Values are empty strings when
not applicable.  See README for naming.

File path parts (always populated when applicable):
full:     The full path, relative or absolute. E.g. `e/app~fv=4mIbJJPq.min.js`.
dir:      Everything up to and including the last "/" of the path. E.g. `e/`.
postDir:  Everything after dir: file name plus the raw quag; may be empty.
file:     Just the file, no directory. E.g. `app~fv=4mIbJJPq.min.js`.
fileBase: No dir, extension, or version. E.g. `app`.
ext:      Extension.  Includes "sub" extensions. E.g. `.min.js`.
extBase:  Base extension, furthest to the right. E.g. `.js`.

URI parts (only populated when `full` parses as a URI with a scheme).
Example: `https://example.com:8081/bob/joe.txt?name=ferret#nose?name=bob`
origin:        e.g. `https://example.com:8081`
postOrigin:    e.g. `/bob/joe.txt?name=ferret#nose?name=bob`
uriBase:       e.g. `https://example.com:8081/bob/joe.txt`
scheme:        e.g. `https`
authority:     e.g. `example.com:8081`
host:          e.g. `example.com`
port:          e.g. `:8081`
uriPath:       e.g. `/bob/joe.txt`
query:         e.g. `name=ferret`
fragment:      e.g. `nose?name=bob`
anchor:        e.g. `nose`
fragmentQuery: e.g. `name=bob`  (Like Go, does not include the leading "?".)
quag:          e.g. `?name=ferret#nose?name=bob`

@typedef  {object} PathParts
@property {string} full
@property {string} dir
@property {string} postDir
@property {string} file
@property {string} fileBase
@property {string} ext
@property {string} extBase
@property {string} origin
@property {string} postOrigin
@property {string} uriBase
@property {string} scheme
@property {string} authority
@property {string} host
@property {string} port
@property {string} uriPath
@property {string} query
@property {string} fragment
@property {string} anchor
@property {string} fragmentQuery
@property {string} quag
 */

/**
JSONNames maps PathParts field names (JS, camelCase) to the JSON names used by
the Go struct tags (snake_case).  Order matches Go's struct field order.
@type {Object<string, string>}
 */
const JSONNames = Object.freeze({
	full: "full",
	dir: "dir",
	postDir: "post_dir",
	file: "file",
	fileBase: "file_base",
	ext: "ext",
	extBase: "ext_base",
	origin: "origin",
	postOrigin: "post_origin",
	uriBase: "uri_base",
	scheme: "scheme",
	authority: "authority",
	host: "host",
	port: "port",
	uriPath: "uri_path",
	query: "query",
	fragment: "fragment",
	anchor: "anchor",
	fragmentQuery: "fragment_query",
	quag: "quag",
})

/**
NewPathParts returns a PathParts with every field set to the empty string,
except `full`.  It is not populated.  See Populate.
@param   {string}    [full=""]
@returns {PathParts}
 */
function NewPathParts(full = "") {
	/** @type {PathParts} */
	let p = {}
	for (const k of Object.keys(JSONNames)) {
		p[k] = ""
	}
	p.full = String(full)
	return p
}

/**
Populated returns a populated PathParts for the given full path.  Go:
`Populated(fullPath string) *PathParts`.
@param   {string}    fullPath
@returns {PathParts}
 */
function Populated(fullPath) {
	let p = NewPathParts(fullPath)
	Populate(p)
	return p
}

/**
Populate populates PathParts from `p.full`, in place, and returns `p`.  Go:
`(*PathParts).Populate()`.  All fields other than `full` are reset first, so a
reused object never holds stale values.
@param   {PathParts} p
@returns {PathParts}
 */
function Populate(p) {
	let full = String(p.full ?? "")
	for (const k of Object.keys(JSONNames)) {
		p[k] = ""
	}
	p.full = full

	let normalized = Normalize(full)
	let u = parseURL(normalized)
	let filePath = normalized
	// For a URI, file parts come from the raw path only, without the query
	// or fragment.  Plain file paths (no scheme) are used as given.
	if (u !== null && u.scheme !== "") {
		let i = filePath.search(/[?#]/)
		if (i >= 0) {
			filePath = filePath.substring(0, i)
		}
	}
	;[p.dir, p.file] = cutPath(filePath, u !== null && u.scheme !== "")
	// Keep the exact remainder so that dir + postDir reconstructs the normalized
	// input, including empty query or fragment delimiters.
	p.postDir = normalized.substring(p.dir.length)

	// Cut on the first "." but keep the "." in ext.
	let [fileBase, ext, found] = cut(p.file, ".")
	p.fileBase = fileBase
	if (found) {
		p.ext = "." + ext
	}
	let li = p.file.lastIndexOf(".")
	if (li > 0) {
		p.extBase = p.file.substring(li)
	}

	// URI.  Will not populate unless scheme is present.
	if (u === null || u.scheme === "") {
		return p
	}
	p.scheme = u.scheme
	p.authority = u.host
	let [host, port, foundPort] = cut(u.host, ":")
	p.host = host
	if (foundPort) {
		p.port = ":" + port
	}
	// Do not include the path separator if the path is only the path separator.
	if (u.path !== "/") {
		p.uriPath = u.path
	}
	p.query = u.rawQuery
	p.fragment = u.fragment // Note: Fragment is not sent by browsers on requests.
	;[p.anchor, p.fragmentQuery] = cut(p.fragment, "?")
	if (p.query !== "") {
		p.quag += "?" + p.query
	}
	if (p.fragment !== "") {
		p.quag += "#" + p.fragment
	}

	// Origin, PostOrigin, and URIBase are only populated for URI's with an
	// authority component (`scheme://...`).
	if (u.hasAuthority) {
		p.origin = p.scheme + "://" + p.authority
		p.postOrigin = p.uriPath + p.quag
		p.uriBase = p.origin + p.uriPath
	}
	return p
}

/**
Normalize converts a Windows drive path (`C:\...` or `C:/...`) or UNC path
(`\\server\share\...`) to forward slashes.  URIs and Unix paths, including
relative names containing a backslash, are returned unchanged.
Go: `Normalize(s string) string`.
@param   {string} s
@returns {string}
 */
function Normalize(s) {
	s = String(s ?? "")
	if (/^[A-Za-z]:[\\/]/.test(s)) {
		return s.replaceAll("\\", "/")
	}
	if (s.startsWith("\\\\")) {
		let rest = s.substring(2)
		let i = rest.search(/[\\/]/)
		if (i > 0) {
			let share = rest.substring(i + 1)
			if (share !== "" && share[0] !== "\\" && share[0] !== "/") {
				return s.replaceAll("\\", "/")
			}
		}
	}
	return s
}

/**
PathCut splits `path` after its last "/", returning the directory and file name.
For plain paths, it is the same as Go's `path.Split`: trailing slashes are kept
in the directory.

For a URI that parses successfully, PathCut cuts only within the URI path, never
inside the scheme or authority.  If the URI path contains no "/", dir is
everything before that path (the scheme and colon, plus any authority).
Unlike Populate, PathCut does not strip a query or fragment.
Go: `PathCut(path string) (dir, file string)`.
@param   {string}   path
@returns {[string, string]} [dir, file]
 */
function PathCut(path) {
	path = String(path ?? "")
	let u = parseURL(path)
	return cutPath(path, u !== null && u.scheme !== "")
}

/**
@param   {string}  path
@param   {boolean} uri
@returns {[string, string]}
 */
function cutPath(path, uri) {
	let start = 0
	if (uri) {
		// Skip the scheme and its colon.
		start = path.indexOf(":") + 1
		if (path.startsWith("//", start)) {
			start += 2
			let i = path.substring(start).search(/[/?#]/)
			start = i >= 0 ? start + i : path.length
		}
	}
	let li = path.lastIndexOf("/")
	let end = li >= start ? li + 1 : start
	return [path.substring(0, end), path.substring(end)]
}

/**
PathPartsJSON returns a plain object using the Go JSON names (snake_case) and
omitting empty values, like Go's `omitempty`.  `full` is always present.
`JSON.stringify(PathPartsJSON(p), null, 4)` matches Go's pretty printed JSON for
the fields Go has.
@param   {PathParts} p
@returns {Object<string, string>}
 */
function PathPartsJSON(p) {
	let o = {}
	for (const [k, j] of Object.entries(JSONNames)) {
		if (k === "full" || (p[k] !== undefined && p[k] !== "")) {
			o[j] = p[k] ?? ""
		}
	}
	return o
}

////////////////////////////////////////////////////////////////////////////////
// Helpers
////////////////////////////////////////////////////////////////////////////////

/**
cut is Go's `strings.Cut`.  Slices `s` around the first instance of `sep`,
returning the text before and after.  If not found returns `[s, "", false]`.
@param   {string} s
@param   {string} sep
@returns {[string, string, boolean]}
 */
function cut(s, sep) {
	let i = s.indexOf(sep)
	if (i >= 0) {
		return [s.substring(0, i), s.substring(i + sep.length), true]
	}
	return [s, "", false]
}

/**
URLParts is the subset of Go's `url.URL` used by Populate.
@typedef  {object}  URLParts
@property {string}  scheme
@property {string}  host         Host or host:port, without userinfo.  Decoded.
@property {boolean} hasAuthority Whether the URI had `//` authority.
@property {string}  path         Decoded path.
@property {string}  rawQuery     Encoded query, without "?".
@property {string}  fragment     Decoded fragment, without "#".
 */

/**
parseURL ports the parts of Go's `net/url.Parse` needed for Populate: scheme,
authority (host and port), path, raw query, and fragment, including Go's
validation.  Returns null where Go would return an error.
@param   {string}        rawURL
@returns {URLParts|null}
 */
function parseURL(rawURL) {
	let [rest, frag] = cut(rawURL, "#")
	/** @type {URLParts} */
	let u = {
		scheme: "",
		host: "",
		hasAuthority: false,
		path: "",
		rawQuery: "",
		fragment: "",
	}

	if (/[\x00-\x1f\x7f]/.test(rest)) {
		return null // net/url: invalid control character in URL
	}
	if (rest === "*") {
		u.path = "*"
	} else {
		let s = getScheme(rest)
		if (s === null) {
			return null // missing protocol scheme
		}
		u.scheme = s[0].toLowerCase()
		rest = s[1]

		;[rest, u.rawQuery] = cut(rest, "?")

		if (!rest.startsWith("/")) {
			if (u.scheme === "") {
				// Relative reference.  Go errors if the first path segment has a
				// colon, otherwise sets path.  Unused by Populate since scheme is
				// empty.
				let seg = rest.split("/")[0]
				if (seg.includes(":")) {
					return null
				}
			} else {
				// Opaque URI (e.g. `mailto:a@example.com`), no path.
				rest = ""
			}
		}
		if (rest.startsWith("//") && (u.scheme !== "" || !rest.startsWith("///"))) {
			u.hasAuthority = true
			let authority = rest.substring(2)
			rest = ""
			let i = authority.indexOf("/")
			if (i >= 0) {
				rest = authority.substring(i)
				authority = authority.substring(0, i)
			}
			let host = parseAuthority(authority)
			if (host === null) {
				return null
			}
			u.host = host
		}
		if (rest !== "") {
			let path = unescape(rest, MODE_PATH)
			if (path === null) {
				return null
			}
			u.path = path
		}
	}

	if (frag !== "") {
		let f = unescape(frag, MODE_FRAGMENT)
		if (f === null) {
			return null
		}
		u.fragment = f
	}
	return u
}

/**
getScheme is Go's `net/url.getScheme`.  Returns `[scheme, rest]`, or null on
"missing protocol scheme".
@param   {string} rawURL
@returns {[string, string]|null}
 */
function getScheme(rawURL) {
	for (let i = 0; i < rawURL.length; i++) {
		let c = rawURL[i]
		if (/[a-zA-Z]/.test(c)) {
			continue
		}
		if (/[0-9+\-.]/.test(c)) {
			if (i === 0) {
				return ["", rawURL]
			}
			continue
		}
		if (c === ":") {
			if (i === 0) {
				return null
			}
			return [rawURL.substring(0, i), rawURL.substring(i + 1)]
		}
		return ["", rawURL]
	}
	return ["", rawURL]
}

/**
parseAuthority is Go's `net/url.parseAuthority`, but only returns the host
(userinfo is validated and discarded).  Returns null on error.
@param   {string} authority
@returns {string|null}
 */
function parseAuthority(authority) {
	let i = authority.lastIndexOf("@")
	let host = parseHost(i < 0 ? authority : authority.substring(i + 1))
	if (host === null) {
		return null
	}
	if (i >= 0) {
		let userinfo = authority.substring(0, i)
		if (!/^[a-zA-Z0-9\-._:~!$&'()*+,;=%@]*$/.test(userinfo)) {
			return null // net/url: invalid userinfo
		}
		if (unescape(userinfo, MODE_USERINFO) === null) {
			return null
		}
	}
	return host
}

/**
parseHost is Go's `net/url.parseHost`.  Returns null on error.
@param   {string} host
@returns {string|null}
 */
function parseHost(host) {
	if (host.startsWith("[")) {
		// IPv6 literal, optionally with a zone (RFC 6874).
		let i = host.lastIndexOf("]")
		if (i < 0) {
			return null // missing ']' in host
		}
		if (!validOptionalPort(host.substring(i + 1))) {
			return null
		}
		let zone = host.substring(0, i).indexOf("%25")
		if (zone >= 0) {
			let h1 = unescape(host.substring(0, zone), MODE_HOST)
			let h2 = unescape(host.substring(zone, i), MODE_ZONE)
			let h3 = unescape(host.substring(i), MODE_HOST)
			if (h1 === null || h2 === null || h3 === null) {
				return null
			}
			return h1 + h2 + h3
		}
	} else {
		let i = host.lastIndexOf(":")
		if (i >= 0 && !validOptionalPort(host.substring(i))) {
			return null // invalid port after host
		}
	}
	return unescape(host, MODE_HOST)
}

/**
validOptionalPort reports whether port is either an empty string or matches
/^:\d*$/.
@param   {string}  port
@returns {boolean}
 */
function validOptionalPort(port) {
	return /^(:[0-9]*)?$/.test(port)
}

const MODE_PATH = 1
const MODE_HOST = 2
const MODE_ZONE = 3
const MODE_USERINFO = 4
const MODE_FRAGMENT = 5

/**
hostSafe reports whether ASCII char `c` may appear unescaped in a host.
(Inverse of Go's `shouldEscape(c, encodeHost)`.)
@param   {string}  c
@returns {boolean}
 */
function hostSafe(c) {
	return /[a-zA-Z0-9!$&'()*+,;=:\[\]<>"\-_.~]/.test(c)
}

/**
unescape is Go's `net/url.unescape`.  Percent decodes `s` (UTF-8), returning
null on invalid escapes or, for hosts, invalid characters.  Invalid UTF-8 is
replaced with U+FFFD.
@param   {string}      s
@param   {number}      mode
@returns {string|null}
 */
function unescape(s, mode) {
	let hasPct = false
	for (let i = 0; i < s.length;) {
		let c = s[i]
		if (c === "%") {
			hasPct = true
			if (i + 2 >= s.length || !isHex(s[i + 1]) || !isHex(s[i + 2])) {
				return null
			}
			let v = parseInt(s.substring(i + 1, i + 3), 16)
			let esc = s.substring(i, i + 3)
			if (mode === MODE_HOST && v < 0x80 && esc !== "%25") {
				return null
			}
			if (mode === MODE_ZONE && esc !== "%25" && v !== 0x20 && v < 0x80 && !hostSafe(String.fromCharCode(v))) {
				return null
			}
			i += 3
			continue
		}
		if ((mode === MODE_HOST || mode === MODE_ZONE) && c.charCodeAt(0) < 0x80 && !hostSafe(c)) {
			return null // invalid character in host name
		}
		i++
	}
	if (!hasPct) {
		return s
	}

	let enc = new TextEncoder()
	let bytes = []
	for (let i = 0; i < s.length;) {
		if (s[i] === "%") {
			bytes.push(parseInt(s.substring(i + 1, i + 3), 16))
			i += 3
			continue
		}
		let cp = s.codePointAt(i)
		let ch = String.fromCodePoint(cp)
		for (const b of enc.encode(ch)) {
			bytes.push(b)
		}
		i += ch.length
	}
	return new TextDecoder().decode(new Uint8Array(bytes))
}

/**
@param   {string}  c
@returns {boolean}
 */
function isHex(c) {
	return /^[0-9a-fA-F]$/.test(c)
}
