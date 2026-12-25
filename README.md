# ComfyUI-Clean-Templates

A productivity and Quality-of-Life (QoL) frontend extension for **ComfyUI** that enhances the built-in **Workflow Templates** library with environment-aware filtering (Local or Partner/API), model size limits, smart Model Family multi-selection, and custom sorting.

![ComfyUI Clean Templates](./assets/preview.png)

---

## 💡 Overview & Purpose

As the ComfyUI Template Library continues to expand with hundreds of diverse community, partner, and cloud workflows, quickly finding the ideal template for your specific hardware setup or connectivity needs is essential.

**ComfyUI-Clean-Templates** provides streamlined organization tools directly inside the template dialog:

- **Environment-Aware Organization**: Easily toggle between local open-source workflows and Partner/API workflows to match your available hardware resources and internet connectivity.
- **Model Architecture Discovery**: Filter by complete Model Families (*Flux*, *Wan Video*, *MiniMax*, *Qwen*, *SDXL*, *SD 1.5*, *Hunyuan*, *LTX Video*, etc.) with a single click, eliminating the need to manually search for individual model variants.
- **Chronological & Alphabetical Sorting**: Discover newly released templates with date-based sorting, or browse alphabetically.
- **Zero Overhead & Native Feel**: Seamlessly integrates into ComfyUI's Vue 3 dialog without altering core files, keeping infinite scroll, search indexing, and pagination 100% intact.

---

## ✨ Features

- 💻 **Local Workflows**: Focus on open-source models that run on your own computer.
- ☁️ **Partner / API Workflows**: Toggle visibility of workflows that call partner or cloud services.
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

## ✅ Compatibility

Tested with **ComfyUI 0.50.0** (frontend **1.62.3**). The toolbar does not appear on frontend 1.41.21.

While this extension is active, the dialog always uses the template library installed with ComfyUI, not the online template catalog that newer frontends can use. Keep ComfyUI updated to receive new templates.

---

## 📦 Installation

### Method 1: Git Clone (Recommended)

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

### Method 2: Manual Download

1. Download this repository as a `.zip` archive.
2. Extract the archive into `ComfyUI/custom_nodes/`.
3. Ensure the folder is named `ComfyUI-Clean-Templates`.
4. Restart ComfyUI.

---

## 🖥️ Usage

1. Open the **Workflow Templates** dialog inside ComfyUI (from the sidebar or menu).
2. The custom toolbar appears directly in the template header bar:
   - Check or uncheck **💻 Local** and **☁️ Partner / API**.
   - Pick your desired sort order (**📅 Date**, **🔤 Alphabetical**, **🔥 Popular**).
   - Set a maximum model **Size**, if you want one.
   - Click **Models** to select one or more model families or tags.
3. Templates update immediately in real time.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
