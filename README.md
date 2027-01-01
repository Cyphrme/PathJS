# PathJS
-------------------------------------

PathJS is a library that enumerates path parts, including files and URI's.

PathJS is the JavaScript port of the Go package
[Cyphrme/Path](https://github.com/Cyphrme/Path).  It is a single, dependency
free ES module (`path.js`) that works directly in the browser via `<script
type="module">` (no bundler) and in Node.

URI parsing is a port of Go's `net/url.Parse` rather than the browser's WHATWG `URL`, so results match Go.


# Usage

Browser (e.g. as a git submodule at `pathjs/`):

```html
<script type="module">
	import * as PathJS from './pathjs/path.js'

	let p = PathJS.Populated(window.location.href)
	console.log(p.fragmentQuery)
</script>
```

Node:

```js
import { Populated, PathCut, PathPartsJSON } from './path.js' // or 'pathjs'

let p = Populated("https://cyphr.me:8081/bob/joe.txt?name=ferret#nose?name=bob")
p.origin        // "https://cyphr.me:8081"
p.uriPath       // "/bob/joe.txt"
p.fragmentQuery // "name=bob"

PathCut("..subdir/test_5~fv=wwjNHrIw.js") // ["..subdir/", "test_5~fv=wwjNHrIw.js"]

// Go's JSON (snake_case, empty values omitted):
JSON.stringify(PathPartsJSON(Populated("/a/e/app.min.js")), null, 4)
```

See [demo.html](demo.html) for a live demo.

## API

| JS                     | Go                                 | Description |
| ---------------------- | ---------------------------------- | ----------- |
| `Populated(fullPath)`  | `Populated(fullPath) *PathParts`   | Returns a new populated `PathParts`. |
| `Populate(p)`          | `(*PathParts).Populate()`          | Populates `p` in place from `p.full`; returns `p`. |
| `PathCut(path)`        | `PathCut(path) (dir, file string)` | Returns `[dir, file]`. |
| `Normalize(s)`         | `Normalize(s) string`              | Converts Windows drive and UNC paths to forward slashes. |
| `NewPathParts(full)`   | `&PathParts{Full: full}`           | Unpopulated `PathParts`, every field `""`. |
| `PathPartsJSON(p)`     | `json.Marshal(p)`                  | Plain object with Go's JSON names, `omitempty`. |
| `JSONNames`            | struct `json` tags                 | Map of JS field name to Go JSON name. |

`PathParts` is a plain object.  Every field is a string, and is `""` when not
applicable.

| JS field (`PathParts`) | Go field        | Go JSON          |
| ---------------------- | --------------- | ---------------- |
| `full`                 | `Full`          | `full`           |
| `dir`                  | `Dir`           | `dir`            |
| `postDir`              | `PostDir`       | `post_dir`       |
| `file`                 | `File`          | `file`           |
| `fileBase`             | `FileBase`      | `file_base`      |
| `ext`                  | `Ext`           | `ext`            |
| `extBase`              | `ExtBase`       | `ext_base`       |
| `origin`               | `Origin`        | `origin`         |
| `postOrigin`           | `PostOrigin`    | `post_origin`    |
| `uriBase`              | `URIBase`       | `uri_base`       |
| `scheme`               | `Scheme`        | `scheme`         |
| `authority`            | `Authority`     | `authority`      |
| `host`                 | `Host`          | `host`           |
| `port`                 | `Port`          | `port`           |
| `uriPath`              | `URIPath`       | `uri_path`       |
| `query`                | `Query`         | `query`          |
| `fragment`             | `Fragment`      | `fragment`       |
| `anchor`               | `Anchor`        | `anchor`         |
| `fragmentQuery`        | `FragmentQuery` | `fragment_query` |
| `quag`                 | `Quag`          | `quag`           |

Functions are PascalCase like Go and [URLFormJS](https://github.com/Cyphrme/URLFormJS);
fields are camelCase.


# URI's
```
                        Full path                          
                            |                              
/‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾\
https://cyphr.me:8081/bob/joe.txt?name=ferret#nose?name=bob
\___/   \___________/\__________/ \_________/ \___________/
  |            |           |            |           |      
scheme     authority    URI path       query      fragment  
        \______/\___/                         \__/\_______/
           |       |                            |      |   
          host     port                      anchor  fquery 
\___________________/\____________________________________/
          |                            |                   
        origin                      post origin            
\_______________________________/\________________________/
                 |                           |             
              URI base                      quag            
\________________________/\_______________________________/
            |                             |
           Dir                        Post Dir
```

Naming for URI Paths
| Name                 | JS              | Example                     |
| -------------------- | --------------- | --------------------------- |
| Full path            | `full`          | https://cyphr.me:8081/bob/joe.txt?name=ferret#nose?name=bob |
| Origin               | `origin`        | https://cyphr.me:8081                                       |
| PostOrigin           | `postOrigin`    | /bob/joe.txt?name=ferret#nose?name=bob                      |
| URIBase              | `uriBase`       | https://cyphr.me:8081/bob/joe.txt                           |
| Quag                 | `quag`          | ?name=ferret#nose?name=bob                                  |
| Scheme               | `scheme`        | https                       |
| Authority            | `authority`     | cyphr.me:8081               |
| Host                 | `host`          | cyphr.me                    |
| Port                 | `port`          | :8081                       |
| URIPath              | `uriPath`       | /bob/joe.txt                |
| Query                | `query`         | name=ferret                 |
| Fragment             | `fragment`      | nose?name=bob               |
| Anchor               | `anchor`        | nose                        |
| FragmentQuery        | `fragmentQuery` | name=bob                    |
| Dir                  | `dir`           | https://cyphr.me:8081/bob/                                  |
| Post Dir             | `postDir`       | joe.txt?name=ferret#nose?name=bob                           |

URI parts are populated only when the full path has a scheme.

Additionally, the file path information will be populated.  For a URI, file
path parts are computed without the query or fragment.
| Name                 | JS        | Example                              |
| -------------------- | --------- | ------------------------------------ |
| Dir                  | `dir`     | https://cyphr.me:8081/bob/           |
| Post Dir             | `postDir` | joe.txt?name=ferret#nose?name=bob    |
| File (filename)      | `file`    | joe.txt                              |
| FileBase             | `fileBase`| joe                                  |
| Extension (ext)      | `ext`     | .txt                                 |
| Extension base       | `extBase` | .txt                                 |


`dir` is everything up to and including the last `/` in the path, and `postDir`
is everything after it, so `dir + postDir` equals `Normalize(full)`.  This follows
Go's `path.Split`.  For URIs, only the URI path is split; the scheme and authority
stay together in `dir`, and the quag does not affect the split.  If a URI path
has no `/`, `dir` is the scheme and colon, plus any authority.

`file`, `fileBase`, `ext`, and `extBase` come from the last path segment.  When
the path ends in `/`, these fields are empty.

| Input | Dir | Post Dir | File |
| --- | --- | --- | --- |
| `/` | `/` | *(empty)* | *(empty)* |
| `/aaaaa/eeeee/` | `/aaaaa/eeeee/` | *(empty)* | *(empty)* |
| `dir//` | `dir//` | *(empty)* | *(empty)* |
| `a` | *(empty)* | `a` | `a` |
| `https://example.com` | `https://example.com` | *(empty)* | *(empty)* |
| `https://example.com/` | `https://example.com/` | *(empty)* | *(empty)* |
| `https://example.com?a=1` | `https://example.com` | `?a=1` | *(empty)* |
| `https://example.com/?a=1` | `https://example.com/` | `?a=1` | *(empty)* |
| `mailto:joe@example.com` | `mailto:` | `joe@example.com` | `joe@example.com` |

`PathCut` uses the same split, but does not remove a query or fragment.

# origin, postOrigin, and uriBase

These fields are populated only when the URI has an authority (`scheme://...`),
including an empty authority such as `http://` or `file:///etc/passwd`.  They
are left empty for opaque URIs (`mailto:joe@example.com`) and path-only URIs
(`http:/x`, `c:/Windows/file.txt`).

| Field      | Construction              | Example                                      |
| ---------- | ------------------------- | -------------------------------------------- |
| origin     | `scheme + "://" + authority` | `https://cyphr.me:8081`                   |
| postOrigin | `uriPath + quag`          | `/bob/joe.txt?name=ferret#nose?name=bob`     |
| uriBase    | `origin + uriPath`        | `https://cyphr.me:8081/bob/joe.txt`          |

If the URI path is only `/`, `uriPath` is left empty.  In that case `origin`
and `uriBase` are the same, and `postOrigin` is just the quag (if any).  For
example, `https://localhost:8081/` has origin and uriBase
`https://localhost:8081` and an empty postOrigin.

# File Path

```
        Full path          
            |              
/‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾\     
/aaaaa/eeeee/app.min.js    
\___________/\________/    
       |         |         
  directory     file       
             \__/\___/    
              |     |     
           base    ext    
                    \__/  
                      |   
                  ext_base
```

File path parts
| Name                 | JS         | Example                              |
| -------------------- | ---------- | ------------------------------------ |
| Full path            | `full`     | /aaaaa/eeeee/app.min.js              |
| Dir                  | `dir`      | /aaaaa/eeeee/                        |
| Post Dir             | `postDir`  | app.min.js                           |
| File (filename)      | `file`     | app.min.js                           |
| FileBase             | `fileBase` | app                                  |
| Extension (ext)      | `ext`      | .min.js                              |
| Ext Base (ext_base)  | `extBase`  | .js                                  |

Without a file name, the trailing slash stays in `dir`:

| Name                 | JS         | Example                              |
| -------------------- | ---------- | ------------------------------------ |
| Full path            | `full`     | /aaaaa/eeeee/                        |
| Dir                  | `dir`      | /aaaaa/eeeee/                        |
| Post Dir             | `postDir`  | *(empty)*                            |
| File (filename)      | `file`     | *(empty)*                            |

If the starting slash is not included in input, it is not included in
output.  This also applies to relative references.  


## Normalization
`Normalize` converts Windows drive paths (`C:\...` or `C:/...`) and UNC paths
(`\\server\share\...`) to forward slashes.  URIs and Unix paths are unchanged,
including relative paths such as `a\b.txt`, because a backslash is a legal Unix
filename character.

`Populate` normalizes its input first.  `full` keeps the original input, and all
other parts use the normalized form.  For example, `C:\a\b.txt` gives `dir`
`C:/a/` and `postDir` `b.txt`.  `C:\a\` gives `dir` `C:/a/` and an empty
`postDir`.  `PathCut` itself only splits on `/`; pass it `Normalize(s)` to split a
Windows path.

# Query Parameters, Fragment Anchors, and Fragment Query Parameters
PathJS supports normal URL **query** parameters.  It also supports **fragment
query** parameters.  Unlike query parameters, fragments are not sent to the
server from the browser, which makes fragments **ideal for sensitive
information**.  We recommend applications use fragment query parameters over
query parameters when possible.   

    https://example.com:8042/over/there?name=ferret#nose?name=bob
    \_____________________________________________/\____________/
               |                                          |
       Sent to the server                            Kept local

For example, the browser requests only `https://example.com` when supplied the
URL `https://example.com#test` and does not include `#test` in the request.
Example.com is unaware of `#test`.

Fragment query parameters are located after the first `#`, then after the next
`?`.  It is ended by the end of the URL, by the next `?`, or other fragment
scheme like the delimiter `:~:`.  

If query parameter and fragment query parameter are set to the same key name,
the fragment query parameter takes precedence.  

Parts of the URL:

    foo://example.com:8042/over/there?name=ferret#nose?name=bob
    \_/   \______________/\_________/ \_________/ \___________/
     |           |            |            |            |
    scheme    authority      path         query      fragment


Where `nose?name=bob` is the **fragment**, `nose` is the **fragment anchor**,
and `name=bob` is the **fragment query**.

Note: like the query and the fragment, the fragment query excludes its `?` delimiter, which is only a separator (per RFC 3986).

See [RFC 3986 for query
parameters](https://www.rfc-editor.org/rfc/rfc3986#section-3.5) and [Wikipedia](https://en.wikipedia.org/wiki/URI_fragment).

Fragment queries also have the advantage of not having size limits like normal
queries, although this is browser dependent.  Fragment query parameters are
"non-standard", but we hope it is useful enough to eventually standardize
through an RFC or other means.  


## Quag

We found it useful to name a super set of query and fragment, dubbed `quag`.
The quag includes `?` and `#`.

    foo://example.com:8042/over/there?name=ferret#nose?name=bob
    \_/   \______________/\_________/ \_________/ \___________/
     |           |            |            |            |
    scheme    authority      path         query       fragment
                                     \_________________________/
                                                  | 
                                                 quag


# Testing
```sh
npm test   # or: node --test
```

`path_test.js` ports the examples from Go's `path_test.go`.
`testdata/populated_golden.json5` is an identical copy of the Go package's
commented golden cases. The test strips comments and trailing commas itself,
so PathJS remains dependency-free.


# See also:
- [Path (Go)](https://github.com/Cyphrme/Path)
- [FileVer](https://github.com/Cyphrme/FileVer)
- [URLFormJS](https://github.com/Cyphrme/URLFormJS)



----------------------------------------------------------------------
# Attribution, Trademark notice, and License
PathJS is released under The 3-Clause BSD License. 

"Cyphr.me" is a trademark of Cypherpunk, LLC. The Cyphr.me logo is all rights
reserved Cypherpunk, LLC and may not be used without permission.
