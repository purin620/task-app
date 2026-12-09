#!/usr/bin/env python3
"""docs/index.html から claude.ai Artifact 版を作る。

使い方:  python3 tools/build_artifact.py [出力先]   （既定: dist/cadence_artifact.html）

Artifact 版は <title> の行から始まり </script> で終わる。外側の <html><head><body> は
Artifact サーバーが付けるので、ここでは取りのぞく（CLAUDE.md §3）。
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src_path = os.path.join(ROOT, 'docs', 'index.html')
out_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'cadence_artifact.html')

src = open(src_path, encoding='utf-8').read().split('\n')
start = next(k for k, line in enumerate(src) if line.startswith('<title>'))
body = [line for line in src[start:] if line not in ('</head>', '<body>')]
while body and body[-1] in ('', '</body>', '</html>'):
    body.pop()

if not body or not body[-1].startswith('</script>'):
    sys.exit('index.html の終わりが </script> ではありません。ファイルの形を確かめてください。')

os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
with open(out_path, 'w', encoding='utf-8') as f:
    f.write('\n'.join(body) + '\n')
print(f'{out_path} を作りました（{len(body)} 行）')
