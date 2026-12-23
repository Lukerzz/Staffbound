# Staffbound

A pixel-art magic adventure seen from above. You and your best friend Ash both choose the same element on Choosing Day. Then Ash learns all four, and the darkness takes him. Cross five lands with your staff and your pet, beat the four wardens, and bring him home using only one element.

- 4 elements to choose from, each with its own basic magic and 3 spells
- 12 pets, 3 for each element, that fight in their own way, give you a perk, grow up, and need care
- 1 big map in 5 parts: earth, water, fire, electric, and corrupted Hearthmere in the middle
- 4 wardens in any order you like, then Ash himself
- 3 quests with Ash and 26 side quests
- 10 of Ash's pages to find
- Character creator, hats, 5 staffs and 3 difficulties

## Play

Download the repository and open `index.html` in a browser. There is nothing to install or build. The game saves by itself in that browser. To move a game to another device, use the save code in Menu, Settings.

## Controls

| | Keyboard | Switch controller |
|---|---|---|
| Walk | WASD or arrows | Left stick |
| Cast magic | J or click | Y, or aim with the right stick |
| Spells | 1, 2, 3 | X, R, ZR |
| Dodge | Space | B |
| Talk, open, touch | E | A |
| Drink a potion | F | ZL |
| Pet page | P | D-pad up |
| Swap element (once golden) | Q | L |
| Map, menu | M, Esc | −, + |

On a phone or tablet, drag on the left side of the screen to walk and use the buttons on the right.

## Files

| File | What it does |
|---|---|
| `js/core.js` | Controls, sound and music |
| `js/art.js` | Every picture, drawn in code |
| `js/data.js` | Elements, spells, pets, monsters, people, pages and quests |
| `js/world.js` | Builds and paints the map |
| `js/game.js` | Saving, the player, magic and pets |
| `js/foes.js` | Monsters and bosses |
| `js/story.js` | Story scenes and the quest system |
| `js/render.js` | Drawing the world and the story pictures |
| `js/ui.js` | Menus, talking, the map and start-up |
