---
title: Getting Started
description: Install the Kāra toolchain and run your first program.
---

## Install a prebuilt binary

Beta builds of `karac` (0.8.x) are published on the
[releases page](https://github.com/karalang/kara/releases); pick the newest
`v0.8.x`, since a beta is a prerelease and is not marked "latest". Each release
carries self-contained bundles (no LLVM or Rust required on your machine) for:

- Linux x86_64 (`x86_64-linux`)
- Linux ARM64 (`aarch64-linux`)
- macOS Apple silicon (`aarch64-macos`)

The Linux builds need glibc 2.35 or newer (Ubuntu 22.04, Debian 12 and later).
Windows, Intel macOS and older distros build from source.

Paste this into a terminal in a fresh directory. It picks your platform, verifies
the download and compiler version, and puts `karac` on your `PATH` only after
all checks succeed:

```sh
kara_install() {
  V=0.8.1
  case "$(uname -s)-$(uname -m)" in
    Darwin-arm64)  P=aarch64-macos ;;
    Linux-x86_64)  P=x86_64-linux ;;
    Linux-aarch64) P=aarch64-linux ;;
    *) printf '%s\n' 'No prebuilt karac for this platform; build from source.' >&2; return 1 ;;
  esac
  T=karac-$V-$P
  U=https://github.com/karalang/kara/releases/download/v$V
  if [ -e "$T" ] || [ -L "$T" ]; then
    printf '%s\n' "$T already exists; choose a fresh directory." >&2
    return 1
  fi
  (
    dest=$PWD
    work=$(mktemp -d "$dest/.karac-install.XXXXXX") || exit 1
    trap 'rm -rf "$work"' 0
    cd "$work" || exit 1
    curl -fLO "$U/$T.tar.gz" || exit 1
    curl -fLO "$U/$T.tar.gz.sha256" || exit 1
    case "$P" in
      aarch64-macos) shasum -a 256 -c "$T.tar.gz.sha256" || exit 1 ;;
      *) sha256sum -c "$T.tar.gz.sha256" || exit 1 ;;
    esac
    tar xzf "$T.tar.gz" || exit 1
    if [ "$P" = aarch64-macos ]; then
      xattr -dr com.apple.quarantine "$T" || exit 1
    fi
    actual=$("./$T/bin/karac" --version) || exit 1
    case "$actual" in
      "karac $V"|"karac $V"+g*) ;;
      *) printf 'Unexpected compiler version: %s\n' "$actual" >&2; exit 1 ;;
    esac
    mv "$T" "$dest/$T" || exit 1
    printf '%s\n' "$actual"
  ) || return 1
  export PATH="$PWD/$T/bin:$PATH"
}
kara_install
```

It should print `karac 0.8.1+g…`. On macOS, the `xattr` line clears the
Gatekeeper quarantine flag that every downloaded binary gets.

The layout is relocatable — `karac` finds its runtime libraries relative to
its own location, so the unpacked directory can live anywhere. The `export
PATH` only lasts for this shell; to make it stick, add it to your shell
profile with the full path, for example
`export PATH="$HOME/karac-0.8.1-aarch64-macos/bin:$PATH"`.

`karac run` (JIT) works out of the box. `karac build` (native binaries)
additionally needs a C linker — `build-essential` on Debian/Ubuntu, Xcode
Command Line Tools on macOS. The WebAssembly target (`--target=wasm_wasi`) also
needs a wasm linker: the `rust-lld` of any rustup toolchain,
or LLVM's `wasm-ld` 20 or newer.

These are pre-1.0 beta builds: expect breakage, and report issues with the
exact `karac --version` string — its `+g<sha>` suffix pins the commit the
binary was built from.

## Build from source

Alternatively, build `karac` yourself. You'll need a
[Rust toolchain](https://rustup.rs) and, when building current `main` with
native support, LLVM 23. On Debian/Ubuntu use
`llvm-23 llvm-23-dev libzstd-dev zlib1g-dev libxml2-dev` from [apt.llvm.org](https://apt.llvm.org), or the repository's
`scripts/ci-install-llvm23.sh`; on macOS use `brew install llvm@23`.
The dynamic LLVM build below does not require libPolly; Linux static LLVM
builds additionally need `libpolly-23-dev`. Set
`LLVM_SYS_231_PREFIX` to `$(llvm-config-23 --prefix)` or
`$(brew --prefix llvm@23)` if LLVM is not detected. For a tagged release,
follow that tag's README for its required LLVM version.

```sh
git clone https://github.com/karalang/kara
cd kara
cargo build --release --features llvm
# Runtime archives for `karac build` — lean first, then full (order matters:
# both emit the same canonical filename).
cargo rustc -p karac-runtime --release --no-default-features --features net --crate-type staticlib
cp target/release/libkarac_runtime.a target/release/libkarac_runtime_min.a
cargo rustc -p karac-runtime --release --crate-type staticlib
```

The compiler is at `target/release/karac`; add it to your `PATH`. See the
[repository README](https://github.com/karalang/kara#getting-started) for the
full recipe, including the WebAssembly runtime archives.

## Hello, world

Create `hello.kara`:

```
fn main() {
    println("Hello, world!");
}
```

Build and run it:

```sh
karac run hello.kara
```

Or compile a native binary:

```sh
karac build hello.kara
./hello
```

## Next steps

Continue with the [Kāra Book](/book/), which follows the compiler’s main branch. For the released compiler, use the installation instructions above.

- Browse the [Kāra repository](https://github.com/karalang/kara)
- See real programs and benchmarks in [kara-katas](https://github.com/karalang/kara-katas)
