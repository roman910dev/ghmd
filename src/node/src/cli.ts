#!/usr/bin/env node

import { readFileSync, writeFileSync } from 'node:fs'
import { strings } from './generated/shared.js'
import type { GhmdMode, GhmdTheme } from './index.js'
import { convertMarkdownToHtml } from './index.js'

function formatHelpMessage() {
	const help = strings.help
	const options = help.options.map(
		({ name, description }) => `    ${name.padEnd(18, ' ')}${description}`,
	)
	return [...help.description, ...options, ...help.footer].join('\n')
}

interface ParsedCliArguments {
	files: string[]
	help: boolean
	theme: GhmdTheme
	embedCss: boolean
	mode: GhmdMode
	title: string
}

function parseCliArguments(args: string[]): ParsedCliArguments {
	const files: string[] = []
	let theme: GhmdTheme = 'system'
	let embedCss = false
	let mode: GhmdMode = 'gfm'
	let help = false
	let title = ""

	for (let i = 0; i < args.length; i++) {
		const arg = args[i]

		if (!arg.startsWith('--')) {
			files.push(arg)
			continue
		}

		if (arg === '--help') {
			help = true
		} else if (arg === '--dark') {
			theme = 'dark'
		} else if (arg === '--light') {
			theme = 'light'
		} else if (arg === '--embed-css') {
			embedCss = true
		} else if (arg === '--no-gfm') {
			mode = 'markdown'
		} else if (arg === '--title') {
			const nextVal = args[i + 1]
			if (nextVal === undefined || nextVal.startsWith('--')) {
				throw new Error('--title option requires a value.')
			}
			title = nextVal
			i++ 
		} else {
			throw new Error(strings.errors.invalidOption.replace('{option}', arg))
		}
	}
	return { files, help, theme, embedCss, mode, title }
}

async function convertFile(
	inputPath: string,
	options: { theme: GhmdTheme; embedCss: boolean; mode: GhmdMode; title: title },
) {
	if (inputPath.endsWith('.html')) throw new Error(strings.errors.htmlExtension)

	const markdown = readFileSync(inputPath, 'utf-8')
	const html = await convertMarkdownToHtml(markdown, {
		...options,
		token: process.env.GITHUB_TOKEN,
	})
	const outputPath = `${inputPath.split('.').slice(0, -1).join('.') || inputPath}.html`

	writeFileSync(outputPath, html)
	return outputPath
}

async function main() {
	const { files, help, ...options } = parseCliArguments(process.argv.slice(2))

	if (help) return console.log(formatHelpMessage())

	for (const file of files) await convertFile(file, options)
}

main()
