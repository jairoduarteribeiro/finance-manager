---
target: library
host: vite-app
prototypes: src/drafts
entry: "{slug}/index.proto.tsx"
providers: proto.canvas.tsx
dev: proto dev
preview: "proto url {slug} --bare"
evidence: "proto evidence {slug} --state <id>"
output: "docs/design/{slug}/"
---

# Prototyping

Compose views in component prototypes; drafts may use markup. Run proto check before review.
