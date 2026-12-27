---
title: FFI & Interop
description: Call existing C libraries from Kāra through the shipped C FFI.
---

Kāra is designed to be **additive**: use the C libraries you already depend
on rather than rewrite them. In 0.8, the supported direction is calling C
from Kāra; exporting Kāra libraries to C or Rust hosts is deferred.

## Calling C from Kāra

Declare foreign functions in an `unsafe extern "C"` block, then use them as
ordinary calls:

```kara
/// # Safety
/// abs is called with a value whose absolute value fits in i32;
/// strlen reads the NUL-terminated bytes of a C string literal.
unsafe extern "C" {
    fn abs(x: i32) -> i32;
    fn strlen(s: *const u8) -> usize;
}

fn main() {
    println(abs(-42));                    // 42
    let msg = c"hello from C land";
    println(strlen(msg.as_ptr()) as i64);  // 17
}
```

This example works under `karac run` (the JIT resolves symbols in-process)
and `karac build` (the binary links them from libc). The essentials:

- **The declaration block is unsafe.** The compiler can't verify foreign
  code, so document the trust contract with a `# Safety` comment on the block.
  The calls themselves do not require a separate unsafe block.
- **C strings cross as `*const u8`.** A `c"..."` literal is a NUL-terminated
  `ref CStr`; hand its pointer to C via `.as_ptr()`.
- **Effects still apply.** Declare known effects at the boundary, for example
  `fn puts(s: *const u8) -> i32 with writes(Console);`. Foreign code
  does not bypass the effect system.

For a non-system-default library, specify the link dependency in the
package's `kara.toml`. The compiler repository's
[zlib example](https://github.com/karalang/kara/tree/main/examples/interop-zlib)
uses `[link]` with `libs = ["z"]` to call the system's compression library.

## Exporting a Kāra library (after 0.8)

The reverse direction — building a Kāra kernel as a static or shared library
for a C or Rust host — is planned, not supported by the 0.8 compiler.
Bodied C exports and `--crate-type staticlib` / `--crate-type cdylib` are not
available there. This does not prevent calling C from Kāra or using ordinary
Kāra packages.

## The full walkthrough

The Kāra Book chapter [FFI and Interop](/book/ch18-interop.html) explains
the supported C-import boundary and the planned library-export design.
