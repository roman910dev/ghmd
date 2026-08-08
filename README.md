# ghmd

ghmd (GitHub Markdown) is an extremely light-weight and simple command line tool to convert GitHub Flavored Markdown (or [plain Markdown](#no-gfm)) to HTML.

It does so by using the [GitHub Markdown API](https://docs.github.com/en/free-pro-team@latest/rest/reference/markdown) in combination with [GitHub Markdown CSS](https://github.com/sindresorhus/github-markdown-css).

It has two available implementations:

-   [Python](https://pypi.org/project/ghmd/)
-   [Node.js](https://www.npmjs.com/package/ghmd-js)
   
The Node.js implementation is browser-compatible. You can use it at:

-   [Browser app](https://ghmd.roman910.dev)
  
## Installation

```bash
# Node.js
npm install -g ghmd-js
```

or

```bash
# Python
pip install ghmd
```

## Usage

### CLI (Node, Python)

Simply run `ghmd` with the path to the markdown file(s) you want to convert. An HTML file will be created in the same directory as the markdown file with the same filename.

```bash
ghmd README.md
# or
ghmd README.md CONTRIBUTING.md
```

> [!NOTE]
> If you don't have the `ghmd` command available after installing, you may need to add the Python or NPM scripts directory to your PATH environment variable.
>
> Otherwise you, can use `python -m ghmd` instead of `ghmd`.

### API (Node)

The Node implementation exposes an API that can be used as follows. This is not available in the Python implementation.

```ts
import { convertMarkdownToHtml } from 'ghmd-js'

const html = await convertMarkdownToHtml('# Hello, world!')
console.log(html)
```

### GitHub Actions

You can deploy to GitHub Pages using [GitHub Actions](https://github.com/features/actions) and [`npx`](https://docs.npmjs.com/cli/v12/commands/npx).

<details>
  <summary><strong>Example Workflow File</strong></summary>

```yaml
name: GitHub Pages with ghmd-js

on:
  push:
    branches:
      - main
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: true

jobs:
  build-and-deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Build HTML using ghmd-js with .ghmdignore
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        run: |
          mkdir -p public

          # Set base exclusions
          FIND_EXCLUDES=(-not -path "./node_modules/*" -not -path "./.github/*" -not -name "README.md")

          # Parse .ghmdignore if it exists
          if [ -f .ghmdignore ]; then
            while IFS= read -r line || [ -n "$line" ]; do
              # Skip empty lines and comments
              [[ -z "$line" \vert{}\vert{} "$line" =~ ^# ]] && continue
              FIND_EXCLUDES+=(-not -path "./$line*" -not -name "$line")
            done < .ghmdignore
          fi

          # Compile Markdown files to HTML
          find . -type f -name "*.md" "${FIND_EXCLUDES[@]}" -exec npx ghmd-js {} --embed-css \;

          # Convert README.md to index.html
          if [ -f README.md ]; then
            npx ghmd-js README.md --embed-css
            mv README.html public/index.html
          fi

          # Move all generated HTML files to the public directory
          mv *.html public/ 2>/dev/null || true

      - name: Setup Pages
        uses: actions/configure-pages@v5

      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: 'public'

      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v5

```
> 🔗 **View Preview:** [Check out the workflow file here](https://github.com/treeentertainment/treeentertainment.github.io/blob/main/.github/workflows/markdown_deploy.yml)

</details>

## Options

### GitHub API Token

By default, ghmd uses unauthenticated requests to the GitHub API, which has a rate limit of 60 requests per hour. To increase this limit to 5000 requests per hour, you can set the `GITHUB_TOKEN` environment variable with a GitHub personal access token:

```bash
export GITHUB_TOKEN=your_github_token_here
ghmd README.md
```

To create a personal access token, visit your [GitHub Settings > Developer Settings > Personal access tokens](https://github.com/settings/tokens) and create a new token (no specific scopes are required).

### `--embed-css`

By default, ghmd will add the remote CSS as a `<link>` tag in the HTML file. If you want to embed the CSS directly into the HTML file so that, for example, you can send the HTML file to someone else and they can view it without an internet connection, you can use the `--embed-css` option.

```bash
ghmd README.md --embed-css
```

### `--light` and `--dark`

The default CSS styles adapt to the system's dark mode setting of the reader. If you want to force the CSS to be light or dark, you can use the `--light` or `--dark` options.

```bash
ghmd README.md --light
# or
ghmd README.md --dark
```

Both `--light` and `--dark` can be used in combination with `--embed-css`.

> [!NOTE]
> Using the `--embed-css` option will result in a ~25 KB larger HTML file size (~18 KB when using `--light` or `--dark`).

### `--no-gfm`

The tool offers two modes: GitHub Flavored Markdown (gfm, default) and plain Markdown. To use the latter, the `--no-gfm` option can be used:

```bash
ghmd README.md --no-gfm
```
