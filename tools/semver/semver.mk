# tools/semver/semver.mk — Reusable, platform-agnostic SemVer + auto-build-number Makefile module.
#
# Standard targets provided:
#   make version              - Print current vMAJOR.MINOR.PATCH_BBBB
#   make version-verify       - Verify checksum + monotonicity (rejects manual edits/decrements)
#   make version-next-build   - Increment build number (+1) within current SemVer
#   make version-bump-patch   - Manually increment PATCH and reset BUILD to 0000
#   make version-bump-minor   - Manually increment MINOR and reset PATCH & BUILD to 0000
#   make version-bump-major   - Manually increment MAJOR and reset MINOR, PATCH & BUILD to 0000

SEMVER_MK_DIR := $(patsubst %/,%,$(dir $(lastword $(MAKEFILE_LIST))))
SEMVER_SH     := $(SEMVER_MK_DIR)/semver.sh
SEMVER_FILE   ?= $(abspath $(SEMVER_MK_DIR)/../..)/.semver.state

.PHONY: version version-verify version-next-build version-bump-patch version-bump-minor version-bump-major

version:
	@sh "$(SEMVER_SH)" --file "$(SEMVER_FILE)" show --tag

version-verify:
	@sh "$(SEMVER_SH)" --file "$(SEMVER_FILE)" verify

version-next-build:
	@sh "$(SEMVER_SH)" --file "$(SEMVER_FILE)" next-build

version-bump-patch:
	@sh "$(SEMVER_SH)" --file "$(SEMVER_FILE)" bump patch

version-bump-minor:
	@sh "$(SEMVER_SH)" --file "$(SEMVER_FILE)" bump minor

version-bump-major:
	@sh "$(SEMVER_SH)" --file "$(SEMVER_FILE)" bump major
