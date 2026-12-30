# ComfyUI-Clean-Templates

A productivity and Quality-of-Life (QoL) frontend extension for **ComfyUI** that enhances the built-in **Workflow Templates** library with a "ready to run" filter, favorites, one-click Local or Partner/API switches, model size limits, smart Model Family multi-selection, and custom sorting.

![ComfyUI Clean Templates](./assets/preview.png)

---

## 💡 Overview & Purpose

As the ComfyUI Template Library continues to expand with hundreds of diverse community, partner, and cloud workflows, quickly finding the ideal template for your specific hardware setup or connectivity needs is essential.

**ComfyUI-Clean-Templates** provides streamlined organization tools directly inside the template dialog:

- **Ready to Run**: See at a glance which workflows you can start right now, and what the others are missing.
- **Local First**: Only local workflows are shown at the start, with one-click switches for local and Partner/API ones.
- **Model Architecture Discovery**: Filter by complete Model Families (*Flux*, *Wan Video*, *MiniMax*, *Qwen*, *SDXL*, *SD 1.5*, *Hunyuan*, *LTX Video*, etc.) with a single click, eliminating the need to manually search for individual model variants.
- **Chronological & Alphabetical Sorting**: Discover newly released templates with date-based sorting, or browse alphabetically.
- **Zero Overhead & Native Feel**: Seamlessly integrates into ComfyUI's Vue 3 dialog without altering core files, keeping infinite scroll, search indexing, and pagination 100% intact.

---

## ✨ Features

- ✅ **Ready to Run**: Show only the workflows whose models and nodes are all installed. Each card also says what is missing: hover the label to see the names.
- ⭐ **Favorites**: Star the templates you use most and show only those. Favorites are saved in your browser.
- 💻 **Local** and ☁️ **Partner / API** switches: Show workflows that run on your own computer, those that call paid partner services, or both.
- 💾 **Model Size Limit**: Show only workflows whose models total up to 10, 20 or 40 GB. Local workflows with no declared size are hidden while a limit is set.
- 🔀 **Flexible OR Selection**: Combine any selection of categories (with a minimum of one active category to ensure templates are always shown).
- 🧠 **Smart Model Families**: Select one or more model families (*Flux*, *Wan*, *Qwen*, *Z-Image*, *Krea*, *HiDream*, *ACE-Step* and more) to see the workflows that use any of them.
- 📅 **Custom Sorting**: Sort templates by:
  - 📅 **Release Date** (Newest first)
  - 🔤 **Alphabetical** (A-Z)
  - 🔥 **Popularity** (Most used)
- ⚡ **Real-Time Reactive Performance**: Built on Pinia store-level reactive interceptors. Zero lag, zero UI flickering, and native Vue 3 lazy-pagination & infinite-scroll are fully preserved.
- 📊 **Accurate Results Counter**: Displays exact count of matching templates versus total available library templates in the dialog footer.
- 🌐 **Automatic Localization**: Detects your ComfyUI language settings automatically (supporting both English and Italian).

---

## 🔍 How It Relates to ComfyUI's Own Filters

ComfyUI already has a **Runs on** filter that separates local workflows from those using an external API. This extension follows the same rule, and replaces the native **Model Filter**, **Runs on** and **Sort** controls with its own toolbar. The native **Tasks** filter stays available. When the extension loads, it clears any selection left in the two native filters it replaces.

Good to know about **Ready to run**:

- Models are matched by file name and folder type, so a renamed file counts as missing.
- Partner / API workflows are never labeled as ready, because they also need an account and credits.

---

## ✅ Compatibility

Tested with **ComfyUI 0.50.0** (frontend **1.62.3**). The toolbar does not appear on frontend 1.41.21.

While this extension is active, the dialog always uses the template library installed with ComfyUI, not the online template catalog that newer frontends can use. Keep ComfyUI updated to receive new templates.

---

## 📦 Installation

### Method 1: ComfyUI Manager

1. Open **ComfyUI Manager** → **Custom Nodes Manager**.
2. Search for `Clean Templates` and install it.
3. Restart ComfyUI.

### Method 2: Git Clone

1. Open a terminal in your ComfyUI installation directory.
2. Navigate to your `custom_nodes` folder:
   ```bash
   cd custom_nodes
   ```
3. Clone this repository:
   ```bash
   git clone https://github.com/linus74/ComfyUI-Clean-Templates.git
   ```
4. Restart ComfyUI (or reload your browser page with **Ctrl + F5**).

### Method 3: Manual Download

1. Download this repository as a `.zip` archive.
2. Extract the archive into `ComfyUI/custom_nodes/`.
3. Ensure the folder is named `ComfyUI-Clean-Templates`.
4. Restart ComfyUI.

---

## 🖥️ Usage

1. Open the **Workflow Templates** dialog inside ComfyUI (from the sidebar or menu).
2. The custom toolbar appears directly in the template header bar:
   - Check or uncheck **💻 Local** and **☁️ Partner / API**.
   - Check **✅ Ready to run** or **⭐ Favorites** to narrow the list. Click the star on a card to add it to your favorites.
   - Pick your desired sort order (**📅 Date**, **🔤 Alphabetical**, **🔥 Popular**).
   - Set a maximum model **Size**, if you want one.
   - Click **Models** to select one or more model families or tags.
3. Templates update immediately in real time.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
