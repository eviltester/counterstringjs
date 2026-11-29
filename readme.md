# CounterString JS

An Example of creating a CounterString tool in JavaScript.

Initially created as a "Snippet" run from chrome dev tools.

The source for this is in the `\snippets` directory.

Then the Snippet was converted into a simple Chrome Extension.

See the `extension` folder.

## Release

Update the versions in `extension/manifest.json`, `package.json`, and `package-lock.json`, then commit and push the changes. Push a matching version tag to build the extension and attach the ZIP to the GitHub Release.

```sh
git tag v0.4.4
git push origin v0.4.4
```

For a local build, run `npm ci` and `npm run build`. The ZIP is written to `releases/`.

### Chrome Web Store updates

Use **Publish to Chrome Web Store** in GitHub Actions to submit the ZIP from an existing GitHub Release to the CounterString store listing. Set up the `chrome-web-store` environment once under **Settings → Environments**, then add a **Required reviewers** rule for manual approval. [GitHub environment setup](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)

- Add `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET`, and `CWS_REFRESH_TOKEN` as environment secrets. Enable the Chrome Web Store API in Google Cloud and authorize the OAuth client as the listing's publisher with the `https://www.googleapis.com/auth/chromewebstore` scope. [Chrome Web Store OAuth setup](https://developer.chrome.com/docs/webstore/using-api/)
- Add `CWS_PUBLISHER_ID` and `CWS_EXTENSION_ID` as environment variables. Find the publisher ID in the Developer Dashboard under **Publisher → Settings** and the extension ID on the item's **Package** tab. [Finding the IDs](https://developer.chrome.com/docs/webstore/using-api/#obtain-your-publisher-id)

Google refresh tokens for external OAuth apps in **Testing** expire after seven days. If a run reports `invalid_grant`, check the token and update `CWS_REFRESH_TOKEN` if it has expired. [Google refresh token expiration](https://developers.google.com/identity/protocols/oauth2#expiration)

After the GitHub Release has its ZIP, select **Run workflow**, enter its tag, and approve the `chrome-web-store` deployment. The workflow checks the ZIP's manifest version, waits for the upload to process, and submits the update to Chrome for review. Chrome publishes the update after it passes review. [Chrome publishing modes](https://developer.chrome.com/docs/webstore/api/reference/rest/v2/publishers.items/publish#PublishType)

## Blog Posts & Videos

Description of writing the snippets version:

- [eviltester.com/blog/eviltester/2019-02-19-counterstring-snippets](https://www.eviltester.com/blog/eviltester/2019-02-19-counterstring-snippets/)
    - [youtu.be/l4D3MGg2iMI](https://youtu.be/l4D3MGg2iMI)
- YouTube Video showing creation of the Chrome Extension
    - [youtu.be/Olz4wo-ILwI](https://youtu.be/Olz4wo-ILwI)

## A Note on events

'copy to clipboard' generation allows you to paste the text into the field
this triggers the normal browser trusted events and all validation supported
by HTML fields and forms will take effect.

Typing and Generate both use JavaScript to trigger events and set values.
JavaScript events are 'synthetic' events which are also called 'untrusted'
events. So browsers do not do exactly the same behaviour with untrusted events.

Generate, sets the value of the field with JavaScript then fires synthetic
events to 'simulate' user input behaviour. These are not guaranteed to trigger all
browser behaviour on edit. If you require this after generating, just edit
one of the chars in the field to trigger any behaviour that JavaScript did
not trigger.

Typing triggers keydown, keyup and input events. This can trigger most javascript
methods that have been assigned as listeners to fields, but does not trigger all
the default browser input validation.

Generate and Typing are useful ways of entering data that is harder to enter for
a human, and can enter data beyond the limits of the HTML validation, making it
suitable for testing.

Paste is suitable for testing the human interaction with the browser events.

## Detailed Description

A CounterString is a string of text e.g. `*3*5*7*9*12*15*` where:

- the string is a specific length e.g. 15
- the last character in the string is an *
- the numbers before each * are the position of the *

This can act as Test Data for helping test the length allowed in forms and other data fields. If the value is truncated then you can tell from the numbers and the '*' how long the string is e.g. `*3*5*7*9*12*15` is 14 characters long because the '*' after 15 is missing.

Counterstrings are commonly used in  exploratory testing.

This extension is a simple CounterString generator, which:

- displays a dialog asking for the number of characters,
- then generates a CounterString of that length
- the CounterString is logged to the dev console to allow copy and pasting,
- the copy to clipboard option is default to make copy pasting easier
- the extension also inserts the CounterString into the value of the field that was selected when the right click context menu was displayed
- this supports supports testing online forms.

Instructions for use:

- right click on and input field
- enter value of CounterString
- CounterString will be logged to the console (use dev tools to see it)
- CounterString will be inserted as the value of the WebElement you clicked on

Note:

- works with forms on the actual page
- this extension does not work with forms embedded in frames

This is open source and source can be found at GitHub:

- https://github.com/eviltester/counterstringjs


### Floating dialog

Click the CounterString toolbar icon or choose **Open Floating Dialog** from the page's right-click menu. Click or Tab into a field to select it. Drag the six-dot grip or the title bar to move the dialog, and click the grip to collapse or expand it.

Right-click the CounterString toolbar icon to open the tools directly. **More CounterString Tools** contains **Inspect Field Text** and **Binary Chop**.

#### String templates

Open **Options** in the floating dialog to load either sample library. CounterString saves the imported samples locally.

- **Load Bug Magnet Data** imports form-testing samples. Size samples such as **Text size → Without spaces → 128b** repeat and trim the base text to the requested length. [Bug Magnet project](https://github.com/gojko/bugmagnet) · [Bug Magnet website](https://bugmagnet.org/)
- **Load Big List of Naughty Strings** imports 212 reviewed BLNS samples and groups them by scanning the value of each sample. The label uses a one-based index within the category, as in `BLNS > Numbers > 1`. Categories with no imported samples are not listed. [Big List of Naughty Strings](https://github.com/minimaxir/big-list-of-naughty-strings)
- **Include exploit payloads** sits beside the **Load Big List of Naughty Strings** button and is cleared by default. Tick it to also import the attack payloads that the default import filters out. They are grouped as **Script Injection**, **SQL Injection**, **Command Injection**, **Interpolation**, **XXE injection**, **Path traversal**, **Template injection**, **Device name**, and **Terminal escape**, and a sample joins a category because of the text it contains, not its position in the list. Load again with the box cleared to remove them again.

Use the payload samples only on systems you are allowed to test.

Below each library's links, **Options** shows **Not loaded** until you import it, then **Imported** with the date and time of the last import.

Choose **String Template** from the **Tool** menu and open the picker under **Text Sample**. Hover over a branch or use the arrow keys to browse. Selecting a sample shows its path above the editable text box. Use **Generate**, **Type**, or **Copy** with the text as edited.

Once either library is loaded, **Repeat Text / Chr** also offers **String Template** as a content type. Open **String Template Category** to choose a library and sample, then set the repeat count.

## How to Install as Chrome Extension?

You can download this from the Chrome Store:

- [The Counterstring Chrome Store Page](https://chrome.google.com/webstore/detail/counterstring/keklpkmokeicakpclclkdmclhgkklmbd)

To install the GitHub release as an unpacked Chrome extension:

1. Download the `counterstringjs-*.zip` asset from [GitHub Releases](https://github.com/eviltester/counterstringjs/releases) and extract it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the extracted folder containing `manifest.json`.

## Regex Data Generation

Regex Data Generation uses the MIT Licensed `randexp.js`

- http://fent.github.io/randexp.js/

## Versions

- 20261129 - 0.4.4
   - Added CounterString tools to the toolbar icon's right-click menu.
   - Added a six-dot grip to drag, collapse, and expand the floating dialog. The close button stays visible in compact layouts.
   - Added locally saved Bug Magnet and reviewed BLNS sample libraries to **String Template** and **Repeat Text / Chr**.
   - Added cascading sample menus, editable text labeled with its sample path, and on-demand generation for Bug Magnet size templates.
   - Grouped BLNS samples by value, numbered them within each category, and kept empty categories visible.
- 20261127 - 0.4.3
   - Added **Open Floating Dialog** to the right-click menu. Drag it by its title and use the Tool menu to switch between the existing tools.
   - Click or Tab into an editable field to update the target. The dialog shows a short CSS selector and keeps your tool settings while you move between fields.
- 20261127 - 0.4.2
   - Added Inspect Field Text to show the current length and declared `maxlength`.
   - Added ASCII Digits, Printable ASCII, and Latin-1 Supplement presets to Generate Range.
   - Added a Copy to Clipboard button for the Binary Chop report.
- 20260115 - 0.4.1
   - added a generate to clipboard (copy to clipboard) option to allow manual pasting
   - use maxlength as default for counterstring if the field has this set
   - make copy to clipboard the default generation option
   - allow esc to close dialogs and make modal so click main page does not close dialog
      - because it was closing too often as I was configuring values
- 20260103 - 0.4.0
   - added optional input event when generating counterstring
   - migrated and expanded features from https://github.com/eviltester/testtoolhub
      - binary chop
      - character range
   - added basic regex functionality from anywaydata.com test data generation as generate or type
      - uses http://fent.github.io/randexp.js/
   - allow 'repeat' to use regex generation
   - simplified UI combine counterstring dialog
   - simplified UI combine range dialog
   - simplified UI combine random dialog
- 20260101 - 0.3.1 - added unit tests, custom dialogs, typing, and repeat functionality
- 20251231 - 0.3 - bug fix amended context menu to use id because it would lose the async returned value
- 20251221 - 0.2 - updated to manifest 3 and new API usage, with extra error handling
- 0.1 using manifest 2

## Publishing extension

https://developer.chrome.com/docs/webstore/publish
