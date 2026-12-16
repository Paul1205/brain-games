import type { Plugin, Rollup } from 'vite'

type OutputChunk = Rollup.OutputChunk

/**
 * Games load on demand, which on its own would make a link straight to a game (like a shared
 * daily puzzle) wait for the main script before it even asks for the game. This adds a tiny script
 * to index.html that reads the route from the URL and starts downloading that game's files at once,
 * alongside the main script.
 *
 * `routes` maps a route id (as in "#/daily/mini") to the game's source file, as imported in App.tsx.
 * The build fails if one of them is no longer a separate file, so this can't go stale silently.
 */
export function routePreload(routes: Record<string, string>): Plugin {
  return {
    name: 'brain-games:route-preload',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const chunks = Object.values(bundle).filter((o): o is OutputChunk => o.type === 'chunk')
      const byFile = new Map(chunks.map((c) => [c.fileName, c]))
      // a chunk and everything it imports statically, i.e. all that has to arrive before it runs
      const closure = (c: OutputChunk, seen = new Set<string>()): string[] => {
        if (seen.has(c.fileName)) return []
        seen.add(c.fileName)
        return [c.fileName, ...c.imports.flatMap((f) => (byFile.get(f) && !byFile.get(f)!.isEntry ? closure(byFile.get(f)!, seen) : []))]
      }
      const files: Record<string, string[]> = {}
      for (const [route, source] of Object.entries(routes)) {
        const chunk = chunks.find((c) => c.isDynamicEntry && c.facadeModuleId?.replaceAll('\\', '/').endsWith(source))
        if (!chunk) this.error(`route-preload: no separate chunk for ${route} (${source})`)
        files[route] = closure(chunk!)
      }
      const html = bundle['index.html']
      if (!html || html.type !== 'asset') this.error('route-preload: index.html not found')
      const script = `<script>(function(){var m=${JSON.stringify(files)};var r=location.hash.replace(/^#\\/?(daily\\/)?/,'').split('/')[0];(m[r]||[]).forEach(function(f){var l=document.createElement('link');l.rel='modulepreload';l.href='./'+f;document.head.appendChild(l)})})()</script>`
      // right after <meta charset> (which must come first): an inline script placed after a
      // stylesheet would wait for the stylesheet to download
      const source = String(html.source)
      const at = source.indexOf('>', source.indexOf('<meta charset')) + 1
      if (at === 0) this.error('route-preload: <meta charset> not found')
      html.source = `${source.slice(0, at)}\n    ${script}${source.slice(at)}`
    },
  }
}
