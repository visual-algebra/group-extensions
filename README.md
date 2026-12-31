# Group extensions & series

An interactive companion to Chapter 6 of Matthew Macauley’s *Visual Algebra*. Open **index.html** for the source version or **dist/Group extensions & series.html** to use the app as a single offline file. Neither needs a local server. The page uses local fonts and runs the group calculations and exports in the browser.

## Guided examples

On Home, expand **More** in any of the six concept cards for 24 examples per card, with 30 in Chutes & ladders and 32 in Central. The thumbnails use the selected series and the actual subgroup data. Browser Back restores the open sets and reading position.

## Collections

Use **Groups → Additional groups → Diagrams** to browse by diagram. The full catalog has 526 groups, including all 137 from Small Group Explorer. **Nonabelian only** leaves 80 original and 288 additional groups. The three collection counts reflect the current filters and view. **Cayley graphs** shows graph thumbnails. In Names, Lattices and Diagrams, **With Cayley graphs** selects 158 groups, including 21 additional groups. A diamond means **No full lattice**. Of the 158 groups with graphs, 140 also have a full lattice.

- **By order** includes all 319 groups of order less than 64, up to isomorphism. All three thumbnail views include [order, number] for the 525 groups with SmallGroups IDs. In Names, **Show all GAP IDs** also adds them to the list and group heading. By default Names shows IDs for repeated names and dot extensions. Compare [36, 7] and [36, 9] for two different actions of C₄ on C₃². Use **Fit diagram** to see a wide drawing, or **Enlarge labels** and scroll for detail.
- Compare the 501 subgroups of A₆ in 22 classes with the 1,058,074 subgroups of PSL₂(ℤ₁₇₃) in 20 classes.
- Try **Derived length = 5** for AGL₂(ℤ₃), or **Nilpotency class = 7** for Q₂₅₆.
- 123 additional groups have individual lattices. The others open directly as diagrams. D₁₇ through D₃₂, SD₃₂, SA₃₂, Dic₂₂, Dic₂₄ and Dic₂₆ also have Cayley graphs. Other additional groups use subgroup IDs to distinguish choices.
- Use the four-corner expand button next to View TeX for a larger view. Press Escape to return. Browser Back restores the group chooser, its filters and scroll position. Use Undo inside the lattice to reverse a subgroup choice. For a review of all 512 additional drawings, run `node test/catalog-review.cjs` and open `test/artifacts/catalog-review.html`.

## Four starting points

- **Composition and chief series** — Start with SL₂(ℤ₃). Descend to Q₈. Each of its three C₄ subgroups is normal in Q₈, but none is normal in the original group. Try the chief game and see why the step through a C₄ disappears. In Q₈ ⋊ C₉, try to find all 12 composition series and all three chief series. **Keep & try another** compares paths and factors.
- **Abelian extensions** — In the derived series of SL₂(ℤ₃), compare the descending exact sequences beside the lattice with the ascending sequences below. A descent with abelian quotient can have a nonabelian kernel. The tower of quotients builds C₃, A₄ and SL₂(ℤ₃) with abelian kernels. Select the A₄ row and use **Check kernel** to exhibit two elements that fail to commute.
- **Central steps** — In Q₁₆, select the normal C₄. Blue marks four central ascents and red marks one descent. Expand the count to see each subgroup by generators and type. Hover or focus to locate a subgroup, then select it to follow that step. Turn off **Highlight all central steps** to isolate the maximal arrows. In SA₈, inspect the two arrows leaving each normal subgroup, including loops. Use **Compare series** on C₈.C₄ to locate the distinct copies of C₄ at Z₁ and L₁. Select **Central ↑** and **Central ↓** in **Iterative extensions** to compare two constructions.
- **Stabilization** — Compare the three series for SL₂(ℤ₃) and S₅. In the first group only the derived series reaches its goal. In the second, all three stabilize before their goals. A construction that stops at a proper quotient is labeled as such.

The activities follow the November 5, 2026 book draft, especially §§6.4–6.6, Figures 6.24–6.27, 6.30–6.31, 6.34, 6.43–6.45 and 6.49–6.51. The diagrams show strict moves. Loops record equality at a stable term. The trivial endpoint has its own row when reached. It contributes no additional step or factor.

## How the views work

- In **Central**, **Reset** restarts the series at its initial subgroup. The **Ascents** and **Descents** switches overlay maximal arrows independently, and **Current only** restricts them to the current term. The arrows start hidden.
- In **Chutes & ladders**, both directions start visible. **Clear selection** removes the focus while preserving the switches. **Reset** also turns both directions back on.

- Available steps are gold for composition, teal for chief, red for abelian and blue for central. Hover or focus to preview a short exact sequence. Click the node or the matching button below. The interval color includes every lattice cover inside a step, even when that step crosses several levels.
- The **Lattice / Diagram** switch is in the subgroup panel. **Normal subgroups** shades normal subgroups gray. A dashed outline remains on highlighted choices that are normal in the original group. In the full lattice, **Conjugacy classes** outlines conjugate subgroups together. **Diagram** groups conjugate subgroups in a single node. The left subscript gives the size of the class. Select a node with multiple legal moves to choose the specific subgroup. Switching between views preserves that choice. Groups with at least 35 subgroups open with this view if it removes at least a third of the nodes. Examples include S₅ and 2I ≅ SL₂(ℤ₅).
- **Exact sequences** shows the descending reading for either direction of play. Follow each kernel down to the middle of the next row. For a series whose terms are all normal in G, the second diagram below follows each quotient up. Select a row to match the two readings. The construction sentences count the extensions used up to each row. On narrow screens they appear below the sequences. Toggle **Captions** to show the quotient and kernel under each highlighted diagram. The interval above the circled kernel reproduces the preceding lattice at exactly the same scale, with the same relative positions. Each reading checks its own kernel before labeling the extension abelian or central. Use the plus button to enlarge the diagrams and scroll horizontally to see the rest.
- **Display** includes **Hide index** and **Hide order**, subgroup labels, normality outlines, fading, symbolic notation and alternate layouts where available. Use the plus and minus controls to zoom and scroll within a dense lattice.
- The chief game runs in both directions. The ascending version takes minimal normal subgroups of successive quotients. The descending version requires every term to be normal in the original group.
- **Maximal only** takes the largest possible abelian or central step. In an abelian descent the lower bound is [H,H]. In a central descent it is [G,H]. The largest central ascent above N is the inverse image of Z(G/N).
- **Build from this series** reuses a completed normal chain with abelian factors. For each adjacent pair K ≤ H it constructs G/K as an extension of G/H by H/K. A chain with a term that fails normality in G cannot be used this way.
- In **Iterative extensions**, the optional Cayley graph shows the new middle group. The marked vertices form its kernel. **Cosets** colors the fibers of the projection. The program identifies the quotient with its catalog copy using a bijective homomorphism and transports the kernel under that identification.
- Use the link icon to preserve the current group, mode, series, kept chain and display options. A local file link works on that computer. After hosting the app, the same feature produces shareable web links.
- **View TeX** offers generic TikZ and visualalgebra.sty. The download icon saves a single SVG or the diagrams together. **Export** previews a replay and provides GIF and, where browser encoding is supported, MP4.

## Source and verification

The original 137 groups and both multiplication conventions come from Small Groups. The generated layouts.js contains the original algebra, catalog, geometry, polyhedra and drawing modules in an isolated scope. The snapshot exposes the original math typesetter to the exact-sequence renderer. The original Small Groups files are never edited.

- smallgroups.json records the GAP 4.16.1 SmallGrp identifiers and, for orders below 64, subgroup and conjugacy class counts. The 96 groups with keys starting with SG use zero-based right regular generator permutations. The build reconstructs the multiplication tables and checks the counts independently.
- catalog-build.cjs constructs 388 catalog groups from explicit operations. It enumerates the subgroups by generating sets and conjugation, checks normalizers, computes commutators and centers, and identifies sections. The result in catalog-data.js ships with the offline app. Regenerate it with `node catalog-build.cjs` before the portable build when group definitions change.
- catalog.js loads the data. For the large simple group PSL₂(ℤ₁₇₃) it uses the class diagram and multiplicities from the Chapter 6 exercise labeled `fig6:PSL(2,173)`. Only the trivial and whole group are subnormal, so no enumeration of the million individual subgroups is required.
- catalog-layout.js places the new diagrams. catalog-positions.json and named layouts use the representative order from catalog-data.js. Check the visual review sheet after changing the enumeration.
- series.js computes moves, stable series, quotient types and kernel identifications.
- draw.js adds intervals, arrows, loops and exact sequences to the gallery diagrams.
- app.js controls the games, comparison, construction, saved views and exports.
- portable.cjs embeds fonts, styles and scripts in the standalone HTML and updates asset hashes in index.html.
- The footer uses the gallery slug group-extensions. The source and standalone builds are independent of that URL.

Run the following commands from the app directory. A normal rebuild uses the existing diagram snapshot.

```sh
node portable.cjs
node test/series.cjs
node test/sections.cjs
node test/catalog.cjs
node test/browser.cjs --all
```

The first three tests need only Node.js. The browser test uses Playwright with Chrome. It exercises both builds and exports, then renders every group with its available views. Browser artifacts go to test/artifacts unless TEST_ARTIFACTS is set.

To refresh the snapshot, run `node sync-layouts.cjs` with Small Groups in the neighboring small-groups directory, or pass `--source=/path/to/small-groups`. Add `--check` for a read-only comparison. Rebuild the portable file and rerun the tests after refreshing. The signature and generator checks in test/sections.cjs independently certify the proper nonabelian quotient names. Run it with `--print` to inspect the mapping when the catalog changes.
