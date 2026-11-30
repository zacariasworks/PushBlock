# Twin Signal

Twin Signal is a short puzzle game about two robots that cannot jump. They work in a foundry and share one controller. Whatever you tell one robot, the other one does too.

**Bump** pushes crates. **Tug** pulls them. Each room is a puzzle. You must move the crates so the two robots split apart, meet again and both reach the cargo lift.

The game moves in steps. One key press moves both robots one tile. Nothing moves while you think, so no room tests your speed. World 1 has 5 rooms.

The first version of this game was called Push Block. It was made for Practice 3 of the Game Design course. That version is kept at the git tag `practica3`.

## Play online

Play it in Chrome at https://zacariasworks.github.io/PushBlock/

## Controls

* Left and Right arrows, or A and D: move both robots one tile
* Down arrow or S: wait one step (the robots stay, the world moves)
* Hold Space while moving: Tug pulls the crate behind it
* Z: undo one step
* R: restart the room
* Enter: start, and go to the next room

Hold a direction to repeat the step. Space and the wait key appear in the rooms that teach them.

## How to run it

1. Download this repository as a ZIP, or clone it.
2. Unzip it and open `index.html` in Chrome.

There is nothing to install. Three.js is included in the `vendor` folder, so the game works with no internet connection.

## How to run the tests

You need Node.js. In the project folder, run:

```
node --test
```

The tests check the step rules, the undo history and every room. For each room, a solver confirms that the written solution wins and that the par is the shortest one.

## Where to edit the rooms

The rooms live in `level.js`, apart from the game code. Each room has a `name`, a `par`, a `solution` and a `map`. Each character in the map is one tile, and the top row comes first:

* `#` wall or floor
* `.` air
* `B` crate
* `^` molten metal
* `1` Bump start
* `2` Tug start
* `G` guard drone that stands still
* `P` patrol drone that walks one tile per step
* `O` exit spot

Each room has exactly one `1`, one `2` and two `O`. All rows of a room must have the same length. A room is at most 16 columns by 9 rows.

`newKey` is `null`, `'pull'` or `'wait'`, and it marks the key the HUD introduces in that room.

The `solution` is a string of letters. `R` is right, `L` is left, `r` is right while pulling, `l` is left while pulling and `W` is wait. The `par` is the length of the shortest solution. If you change a map, the tests will tell you when the par is no longer true.

To look at a room fast, open `index.html?room=3`. Add `&debug` to get a `twinDebug` object in the browser console.

## Where to change how it feels

The feel constants sit together at the top of the game script in `index.html`, under the comment `FEEL CONSTANTS`. The most useful ones are:

* `STEP_TIME`: how long a robot takes to move one tile
* `FALL_TIME`: how long something takes to fall one tile
* `REPEAT_DELAY`: how long a held key waits before it repeats
* `REPEAT_INTERVAL`: the time between repeated steps
* `RESET_TIME`: the flash before a room restarts after a mistake
* `CAMERA_TILT`: how many degrees the camera looks down

## Files

* `index.html`: the page, the screens, the drawing and the sounds
* `level.js`: the rooms
* `rules.js`: the step rules, with no drawing
* `session.js`: the steps, the undo history and the restart
* `vendor/three.min.js`: Three.js r128, for offline play
* `tests/`: the tests for `node --test`
* `itch/page_copy.md`: the text for the itch.io page
* `README.md`: this file

## Credits

* Game design and code: Zacarias Perez Hernandez
* 3D graphics: [Three.js](https://threejs.org) r128, MIT license
* Font: Fredoka, from Google Fonts
* All shapes and sounds are made in code, with no image or audio files.

This project was developed for Jose Luis David Bonilla Carranza's video game design class.
