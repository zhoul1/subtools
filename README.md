# Subtools - Proxy Aggregator

[🇨🇳 中文文档](./README_zh.md) | [🇬🇧 English](./README.md)

A comprehensive dashboard to aggregate, manage, deduplicate, and generate subscriptions for Hysteria2, VLESS, and Trojan nodes. Features AI-powered smart tagging and group management.

## Features

- **Node Aggregation:** Import proxy nodes from various sources including Hysteria2, VLESS, and Trojan.
- **Node Management:** View, edit, and delete nodes in a centralized, easy-to-use dashboard.
- **Deduplication:** Automatically detect and remove duplicate nodes based on their configuration.
- **Smart Tagging (AI-Powered):** Utilize AI (Gemini) to automatically categorize and tag nodes based on their characteristics (e.g., region, speed, provider).
- **Subscription Generation:** Export your managed nodes as a subscription link or text for easy import into proxy client apps.
- **Dark/Light Mode:** Full support for dark and light themes.
- **Multi-language Support:** Built-in support for multiple languages.

## Tech Stack

- **Frontend Framework:** React 19
- **Routing:** React Router v6
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Charts:** Recharts
- **AI Integration:** Google GenAI SDK (Gemini API)
- **Build Tool:** Vite
- **Language:** TypeScript

## Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd subtools
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   Create a `.env.local` file in the root directory and add your Gemini API key if you want to use the AI tagging feature:
   ```env
   GEMINI_API_KEY=your_api_key_here
   ```

### Running the Development Server

Start the development server:
```bash
npm run dev
```
The application will be available at `http://localhost:3000`.

### Building for Production

To build the application for production:
```bash
npm run build
```
The built files will be in the `dist` directory.

## Usage

1. **Dashboard:** View an overview of your nodes, statistics, and their statuses.
2. **Node Manager:** Manage your existing nodes, edit configurations, and delete unwanted ones.
3. **Import:** Paste your node URIs (e.g., `vless://...`, `hysteria2://...`, `trojan://...`) to import them into the system. The system will automatically parse and extract node details.
4. **Subscription:** Generate a subscription link or copy the base64 encoded subscription data to use in your proxy clients (like v2rayN, Clash, Shadowrocket, etc.).

## Project Structure

- `/components/`: Reusable UI components (Sidebar, StatsCard, etc.)
- `/contexts/`: React Contexts for global state management (Theme, Language)
- `/pages/`: Main page components (Dashboard, NodeManager, Import, Subscription)
- `/services/`: External service integrations (Node parsing logic, Gemini API service)
- `/types.ts`: TypeScript interfaces and types definition
- `/constants.ts`: Global constants and configuration

## License

This project is open-source and available under the MIT License.
