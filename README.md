# nativeDSA

Learn data structures and algorithms by writing C++. Every value is a bead, every array is a thread, and your code moves them.

It is one Expo project that runs as an Android app and as a website.

## What's inside

- **65 lessons.** Searching, sorting, recursion, lists, hashing, trees, heaps, greedy choices, dynamic programming, graphs and shortest paths. You type each algorithm line by line, then write the whole function and watch it run.
- **12 challenges.** Reach a goal with your own code. Any way that works counts.
- **A sandbox.** Write any C++ you like and see what happens in memory.
- **Playback.** Play every run step by step, change the speed, or drag back and forth.
- **A preview before you press Run.** It says what your code would change, or what is wrong with it.
- **C++ with the STL, on your device.** The app runs the code by itself, so it works without internet.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run web
```

For a phone or an emulator, with Android Studio or Xcode installed:

```bash
npm run android
npm run ios
```

## Check it

```bash
npm run lint
npx tsc --noEmit
npm run build:web
```

## Put it online

- **Website:** connect the repository to Netlify. `netlify.toml` has all the settings, and every push to `main` updates the site.
- **Google Play:** `npx eas-cli build --platform android` makes the file to upload. It needs an Expo account.

## How it works

| Folder | What it does |
| --- | --- |
| `src/cpp` | Runs C++. `runCode(program, code)` returns the new memory and every moment on the way. No React, no side effects. |
| `src/scene` | Turns memory into threads, trees, graphs and tables, with a place for every bead. |
| `src/content` | The lessons, challenges and sandbox examples, written as data. |
| `src/session` | What happens in a lesson, a challenge or the sandbox, and the preview. |
| `src/progress` | Finished lessons and solved challenges, kept on the device. |
| `src/components`, `src/app` | The interface and the pages. |

Files that end in `.web.ts` or `.web.tsx` replace the file with the same name on the website.

To add a lesson, add it to a file in `src/content/lessons`. A step is solved when its `check` prints the same after your code as after the `solution`.

## Which C++ it knows

- `int`, `long long`, `double`, `char`, `bool`, `string`, `auto`, references, pointers, `new` and `delete`
- `if`, `switch`, all loops, functions, recursion, lambdas, `struct` with methods and constructors
- `vector`, `array`, `pair`, `list`, `deque`, `stack`, `queue`, `priority_queue`, `set`, `multiset`, `map`, `unordered_set`, `unordered_map`, iterators
- `sort`, `swap`, `find`, `reverse`, `lower_bound`, `accumulate`, `next_permutation`, heaps and more

It leaves out templates of your own, inheritance, exceptions, threads and input. Code that would crash or misbehave in real C++, like an index outside of a vector, stops with an explanation.

Built with Expo, React Native, TypeScript, Reanimated and React Native SVG.
