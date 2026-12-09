# Reusable SemVer + Auto-Build Component (`tools/semver/`)

A zero-dependency, POSIX-portable SemVer (`vMAJOR.MINOR.PATCH_BBBB`) manager deployed from `ssh-manager`.

## Invariants
1. **Manual-only monotonic SemVer bumps:** `MAJOR`, `MINOR`, and `PATCH` are incremented only via explicit `make version-bump-{patch,minor,major}` (or `npm run version:bump:{patch,minor,major}`) commands. **No decrement or arbitrary set is allowed.**
2. **Automatic build counter:** Every build automatically increments `BUILD` by `+1` within the same SemVer (`v2.1.0_0000` → `v2.1.0_0001` → `v2.1.0_0002`).
3. **Build resets on SemVer bump:** Incrementing `patch`, `minor`, or `major` resets all lower components and `BUILD` back to `0000` (`v2.1.0_0004` → `v2.1.1_0000`).
4. **Never manually edited:** `.semver.state` is protected by a SHA-256 integrity checksum, a recorded high-water mark, and git `HEAD` monotonicity verification. Any hand edit or downgrade fails immediately.

## Commands

```sh
make version                # Print current version (e.g. v2.1.0_0000)
make version-verify         # Verify checksum + git HEAD monotonicity
make version-bump-patch     # Bump PATCH + reset build to 0000 + sync manifests
make version-bump-minor     # Bump MINOR + reset patch & build to 0000 + sync manifests
make version-bump-major     # Bump MAJOR + reset minor, patch & build to 0000 + sync manifests
make build                  # Increment build (+1), sync version, and build IDE + plugin
make package                # Increment build (+1), build, and package .vsix named with version tag
```
