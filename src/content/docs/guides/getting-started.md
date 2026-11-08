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

Download the newest tarball for your platform, then:

```sh
tar xzf karac-*.tar.gz
export PATH="$PWD/karac-<version>-<platform>/bin:$PATH"
karac --version
```

The layout is relocatable — `karac` finds its runtime libraries relative to
its own location, so the unpacked directory can live anywhere. Add the
`export PATH` line to your shell profile to make it stick.

On macOS, Gatekeeper quarantines downloaded binaries; clear it once after
unpacking:

```sh
xattr -dr com.apple.quarantine karac-<version>-<platform>
```

`karac run` (JIT) works out of the box. `karac build` (native binaries)
additionally needs a C linker — `build-essential` on Debian/Ubuntu, Xcode
Command Line Tools on macOS. WebAssembly targets (`--target=wasm_wasi` /
`wasm_browser`) also need a wasm linker: the `rust-lld` of any rustup toolchain,
or LLVM's `wasm-ld` 20 or newer.

These are pre-1.0 beta builds: expect breakage, and report issues with the
exact `karac --version` string — its `+g<sha>` suffix pins the commit the
binary was built from.

## Build from source

Alternatively, build `karac` yourself. You'll need a
[Rust toolchain](https://rustup.rs) and, for native compilation, LLVM 22.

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

Full language documentation is in progress. Until then:

- Browse the [Kāra repository](https://github.com/karalang/kara)
- See real programs and benchmarks in [kara-katas](https://github.com/karalang/kara-katas)
