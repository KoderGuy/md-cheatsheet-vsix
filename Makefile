SEMVER_FILE := $(abspath .semver.state)
include tools/semver/semver.mk

.PHONY: build build-ide build-plugin package release release-check typecheck test-semver version-sync \
        bump-patch bump-minor bump-major

version-sync:
	@node scripts/sync-version.mjs

bump-patch: version-bump-patch version-sync

bump-minor: version-bump-minor version-sync

bump-major: version-bump-major version-sync

typecheck: version-sync
	@npm run typecheck

build:
	@npm run build

build-ide:
	@npm run build:ide

build-plugin:
	@npm run build:plugin

package:
	@npm run package:vsix

release-check:
	@node scripts/release.mjs --dry-run

release:
	@node scripts/release.mjs

test-semver:
	@sh tools/semver/test_semver.sh
