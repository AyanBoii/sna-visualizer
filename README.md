# SNA Visualizer: Graph Partitioning

A simplified, interactive visualization of the **Kernighan-Lin Algorithm** (Greedy Variation) for Social Network Analysis.

This tool simulates **Community Detection** by attempting to split a random graph into two distinct groups (partitions) while minimizing the number of edges that cross between them (the "Cut Cost").

## 📸 Demo Screenshot

![App Screenshot](demo.png)

*(Note: Place a file named `screenshot.png` in the root directory of this repository, or update the path above to point to your image.)*

## 🚀 Features

- **Force-Directed Physics:** Nodes naturally repel each other while being attracted by edges, with added "gravity" pulling them toward their assigned partition center.
- **Real-Time Visualization:** Watch the algorithm evaluate nodes and swap them between groups to reduce tension.
- **Interactive Controls:**
  - **Auto Solve:** Runs the optimization loop automatically.
  - **Single Step:** Execute one swap at a time to analyze the decision process.
  - **Shuffle:** Randomize partitions to see how the algorithm recovers from a high-entropy state.
- **Responsive Canvas:** Adapts to different screen sizes while maintaining high-resolution rendering.

## 🛠️ Tech Stack

- **Frontend:** React 18
- **Build Tool:** Vite
- **Styling:** Tailwind CSS v4
- **Icons:** Lucide React

## ⚙️ Installation & Setup

1. **Clone the repository**
   ```bash
   git clone [https://github.com/YOUR_USERNAME/sna-visualizer.git](https://github.com/YOUR_USERNAME/sna-visualizer.git)
   cd sna-visualizer