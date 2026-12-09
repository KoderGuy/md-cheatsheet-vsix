#!/bin/sh
# Standalone test suite for tools/semver/ (runs in an isolated temp dir with zero language deps).
set -eu

SCRIPT_DIR=$(cd "$(dirname "$0")" && pwd -P)
TMPDIR_ROOT=$(mktemp -d "${TMPDIR:-/tmp}/semver-test.XXXXXX")
trap 'rm -rf "$TMPDIR_ROOT"' EXIT

cp -R "$SCRIPT_DIR" "$TMPDIR_ROOT/semver"
SH="$TMPDIR_ROOT/semver/semver.sh"
SF="$TMPDIR_ROOT/project/.semver.state"

assert_eq() {
	if [ "$1" != "$2" ]; then
		printf 'FAIL: %s: expected %s, got %s\n' "$3" "$1" "$2" >&2
		exit 1
	fi
}

assert_fail() {
	_desc="$1"
	shift
	if "$@" >/dev/null 2>&1; then
		printf 'FAIL: %s: expected non-zero exit but succeeded\n' "$_desc" >&2
		exit 1
	fi
}

# 1. Fresh init at v2.1.0_0000
out=$(sh "$SH" --file "$SF" init 2.1.0)
assert_eq "v2.1.0_0000" "$out" "init 2.1.0"
assert_eq "v2.1.0_0000" "$(sh "$SH" --file "$SF" show --tag)" "show --tag"
assert_eq "v2.1.0+0"    "$(sh "$SH" --file "$SF" show --full)" "show --full"
assert_eq "v2.1.0"      "$(sh "$SH" --file "$SF" show --semver)" "show --semver"
assert_eq "2.1.0"       "$(sh "$SH" --file "$SF" show --raw)" "show --raw"
assert_eq "0"           "$(sh "$SH" --file "$SF" show --build)" "show --build"
assert_eq "0000"        "$(sh "$SH" --file "$SF" show --build-padded)" "show --build-padded"

# Re-init must fail
assert_fail "re-init refused" sh "$SH" --file "$SF" init 2.1.0

# 2. Automatic build increments within same SemVer
assert_eq "v2.1.0_0001" "$(sh "$SH" --file "$SF" next-build)" "next-build 1"
assert_eq "v2.1.0_0002" "$(sh "$SH" --file "$SF" next-build)" "next-build 2"

# 3. Manual patch/minor/major bumps reset build (and lower fields) to 0000
assert_eq "v2.1.1_0000" "$(sh "$SH" --file "$SF" bump patch)" "bump patch resets build"
assert_eq "v2.1.1_0001" "$(sh "$SH" --file "$SF" next-build)" "next-build after patch"
assert_eq "v2.2.0_0000" "$(sh "$SH" --file "$SF" bump minor)" "bump minor resets patch+build"
assert_eq "v2.2.0_0001" "$(sh "$SH" --file "$SF" next-build)" "next-build after minor"
assert_eq "v3.0.0_0000" "$(sh "$SH" --file "$SF" bump major)" "bump major resets minor+patch+build"

# 4. Forbidden commands / decrements rejected
assert_fail "decrement command rejected" sh "$SH" --file "$SF" decrement
assert_fail "set command rejected" sh "$SH" --file "$SF" set 0.0.1
assert_fail "invalid bump level rejected" sh "$SH" --file "$SF" bump -1

# 5. Tamper detection: manual edit to state file must fail verify/next-build/bump
cp "$SF" "${SF}.bak"
sed 's/^BUILD=0$/BUILD=99/' "$SF" > "${SF}.tampered"
mv "${SF}.tampered" "$SF"
assert_fail "manual edit fails verify" sh "$SH" --file "$SF" verify
assert_fail "manual edit fails next-build" sh "$SH" --file "$SF" next-build
assert_fail "manual edit fails bump" sh "$SH" --file "$SF" bump patch
mv "${SF}.bak" "$SF"
sh "$SH" --file "$SF" verify >/dev/null

# 6. Git HEAD monotonicity guard
if command -v git >/dev/null 2>&1; then
	GDIR="$TMPDIR_ROOT/gitproj"
	mkdir -p "$GDIR"
	git -C "$GDIR" init -q
	git -C "$GDIR" config user.email "test@example.com"
	git -C "$GDIR" config user.name "Test"
	GSF="$GDIR/.semver.state"
	sh "$SH" --file "$GSF" init 2.1.0 >/dev/null
	cp "$GSF" "$TMPDIR_ROOT/older.state"
	sh "$SH" --file "$GSF" bump patch >/dev/null
	git -C "$GDIR" add .semver.state
	git -C "$GDIR" commit -q -m "v2.1.1_0000"
	cp "$TMPDIR_ROOT/older.state" "$GSF"
	assert_fail "git HEAD downgrade rejected" sh "$SH" --file "$GSF" verify
	assert_fail "git HEAD downgrade blocks next-build" sh "$SH" --file "$GSF" next-build
fi

# 7. Makefile integration smoke test in isolated project
MDIR="$TMPDIR_ROOT/mkproj"
mkdir -p "$MDIR"
cat > "$MDIR/Makefile" <<EOF
SEMVER_FILE := $MDIR/.semver.state
include $TMPDIR_ROOT/semver/semver.mk
EOF
sh "$SH" --file "$MDIR/.semver.state" init 2.1.0 >/dev/null
assert_eq "v2.1.0_0000" "$(make -s -C "$MDIR" version)" "make version"
assert_eq "v2.1.0_0001" "$(make -s -C "$MDIR" version-next-build)" "make version-next-build"
assert_eq "v2.1.1_0000" "$(make -s -C "$MDIR" version-bump-patch)" "make version-bump-patch"
assert_eq "v2.2.0_0000" "$(make -s -C "$MDIR" version-bump-minor)" "make version-bump-minor"
assert_eq "v3.0.0_0000" "$(make -s -C "$MDIR" version-bump-major)" "make version-bump-major"

printf 'PASS: tools/semver standalone & Makefile test suite passed\n'
