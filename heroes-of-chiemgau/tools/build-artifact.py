"""Erzeugt aus index.html eine Fassung für ein claude.ai-Artifact (ohne eigenes HTML-Gerüst)."""
import re, sys
src = open(sys.argv[1] if len(sys.argv) > 1 else 'index.html', encoding='utf-8').read()
head = src[src.index('<head>') + 6:src.index('</head>')]
body = src[src.index('<body>') + 6:src.rindex('</body>')]
head = re.sub(r'<meta charset[^>]*>\s*', '', head)
head = re.sub(r'<meta name="viewport"[^>]*>\s*', '', head)
title = re.search(r'<title>.*?</title>', head).group(0)
head = head.replace(title, '')
out = title + '\n' + head.strip() + '\n' + body.strip() + '\n'
open(sys.argv[2] if len(sys.argv) > 2 else 'dist.html', 'w', encoding='utf-8').write(out)
print('ok', len(out))
