.PHONY: install install-hooks typecheck build dev preview clean deploy-check

install:
	npm ci

# Idempotent — also runs automatically via npm's "prepare" lifecycle.
install-hooks:
	bash scripts/install-git-hooks.sh

typecheck:
	npm run typecheck

build:
	npm run build

dev:
	npm run dev

preview:
	npm run preview

# Local equivalent of the CI gates. Run this before pushing if you're unsure.
deploy-check: typecheck build
	@echo "deploy-check OK — safe to push to production"

clean:
	rm -rf dist node_modules

# SDK is a normal remote dependency now: @vendidit/auth-client +
# @vendidit/auth-shared are pulled from github:Vendidit/*#main at install
# (they commit their dist). To pick up new SDK code, re-resolve the ref:
#   npm install @vendidit/auth-client@github:Vendidit/auth-client#main \
#               @vendidit/auth-shared@github:Vendidit/auth-shared#main
# then commit the updated package-lock.json. No vendoring, no local copy.
