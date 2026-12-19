# The Exile of Aphrodisia (2023) modding wiki

There are two ways to see this WIKI. You could run it local, or load it from Github Pages: [https://goldendawn69.github.io/Exile-Aphrodisia-Mods/Wiki/](https://goldendawn69.github.io/Exile-Aphrodisia-Mods/Wiki/)

Open [index.html](index.html) in a browser from a local copy of the repository and choose [data/reference.json](data/reference.json) when prompted. This works offline. GitHub's code viewer only displays the source.

For automatic loading, run `py -m http.server 8000 --bind 127.0.0.1` from the Wiki folder on Windows and visit [the local wiki](http://127.0.0.1:8000/). Stop it with Ctrl+C. The same folder can be served on a static site without a build step.

## Maintaining the reference

Edit data/reference.json. The HTML, CSS and JavaScript only handle presentation and navigation. The JSON can be reused by an editor without loading the wiki. Entries have a unique stable id used in URL fragments, a group, title and summary. Optional steps contain a heading, paragraph and optional text block. Examples are JSON values. Links contain entry IDs. Source paths are relative to the repository at sampleCommit.

* **Sample** means the keyword appears in a sample array. Examples may be normalised or adapted.
* **Parser** means the keyword and value shape were identified by static inspection. Examples need testing.
* **Caution** marks known restrictions or incomplete information. Exclude these entries from automatic suggestions until reviewed.

The initial data covers Steam 1.0.3.2, specifically RequirementJsonParser and EffectJsonParser in GameAssembly.dll (SHA-256 d19d3acf295069047b436d5ea8be1bc64cb807328dfcd1ee05f100644dca09dd). Keep game binaries outside the repository. [Developer release notes](https://www.patreon.com/BlueFairyMediaGames/posts/exile-of-2023-v1-79309757) describe the installation path and validation menu.

Before publishing a change, run `py -m json.tool data/reference.json > NUL` on Windows. Check links, search for an exact keyword and copy an example. Record in-game results separately from parser findings.
