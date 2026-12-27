<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Thermomix Recipe Genius POC

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![xAI Grok](https://img.shields.io/badge/xAI%20Grok-000000?logo=x&logoColor=white)](https://x.ai/)

An intelligent web application that generates and converts recipes for the Thermomix TM6 with **precision weight-based measurements**. It uses a model running **on your own machine or network** by default; Google Gemini and xAI Grok are available if you select them. All recipes emphasize the Thermomix's built-in digital scale for accurate, professional-grade cooking.

<!-- current-status:start -->
## Current status

Last update applied: 2026-12-27.

**Changed in this update**

- A local model server is the default recipe provider.
- Removed a personal app link.
- Updated `.gitignore`.

**Checked**

- On macOS: 16 tests pass and the production build succeeds.
- A recipe was generated in a browser with Ollama.

**Known issues**

- The dev server forwards model requests without checking where they come from. Run it only while you use it.

**Not checked**

- The static build without the dev server, LM Studio and vLLM.
<!-- current-status:end -->

## 🤖 How the App Works

### Recipe Generation
The app generates recipes with your local model, or with Google Gemini or xAI Grok if you select one, with a strong emphasis on **weight-based measurements** (grams/ounces) rather than volume.

### Supported AI Providers

#### 🏠 Local AI (default)
- **Provider**: any OpenAI-compatible server, such as Ollama, LM Studio or vLLM
- **Model**: `llama3.1:8b` unless you set `LLM_MODEL`
- **Note**: No API key. See [Use your own local AI](#-use-your-own-local-ai)

#### 🤖 Google Gemini
- **Provider**: Google Gemini 1.5 Pro
- **Strengths**: Excellent structured output, reliable JSON formatting
- **Best for**: Consistent, well-formatted recipes

#### 🧠 xAI Grok
- **Provider**: Grok-2-1212 by xAI
- **Strengths**: Creative responses, helpful explanations
- **Best for**: Innovative recipe ideas and variations
- **Note**: Includes special JSON extraction for markdown-formatted responses

### System Instructions
All providers receive identical instructions to:
- Use grams as the primary unit for ALL ingredients (e.g., "200 g flour", "50 g butter")
- Emphasize the Thermomix's built-in digital scale
- Avoid volume measurements when possible
- Place ingredients directly on the scale in the mixing bowl

### Recipe Structure
- **Ingredients**: Listed with precise weight amounts (e.g., "200 g all-purpose flour")
- **Steps**: Include instructions that reference weighing, but these are text-based only

### The Thermomix TM6 Reality
- **Built-in Scale**: The TM6 does have an integrated digital scale in the mixing bowl
- **Manual Process**: Users must physically place ingredients on the scale and add them until the target weight is reached
- **No App Integration**: The web app has **no direct connection** to the physical Thermomix device

### What Actually Happens
1. The app generates recipes like: "Add 200 g flour to the mixing bowl"
2. The user reads this on their screen
3. The user manually places the mixing bowl on the scale and adds flour until it shows 200g
4. The Thermomix then uses its other functions (mixing, cooking, etc.) based on the recipe steps

### Conclusion
The app successfully creates **weight-focused recipes** that are optimized for the Thermomix's scale capabilities. However, the actual weighing process requires **manual user interaction** with the physical device - the app provides the instructions, but doesn't automate the weighing itself.

## ✨ Features

- **🏠 Local AI by default**: Recipes are generated on your own machine or network; Google Gemini and xAI Grok are optional
- **🎯 Weight-Based Precision**: All recipes use grams/ounces as primary measurements
- **⚖️ Scale-Optimized**: Instructions designed for Thermomix's built-in weighing system
- **🔄 Recipe Generation**: Create original recipes from simple descriptions
- **📋 Recipe Conversion**: Transform any recipe into weight-based Thermomix format
- **🎛️ TM6 Optimized**: Specific speed settings, temperatures, and durations
- **🧪 API Testing**: Built-in functionality to test your API keys
- **💾 Recipe Storage**: Save and manage your favorite recipes
- **📱 Modern UI**: Clean, responsive interface built with React and Tailwind CSS

## 🚀 Future Versions

We're planning exciting enhancements to bring Thermomix Recipe Genius even closer to seamless integration:

- **🖥️ Official Software Integration**: Direct connection with Thermomix's official Cookidoo platform
- **📤 Recipe Upload**: Automatically add generated recipes to your Thermomix online account
- **🔌 Hardware API**: Real-time weighing data and automated recipe execution
- **📱 Mobile App**: Native iOS/Android apps with enhanced Thermomix connectivity
- **🤖 Smart Scaling**: AI-powered recipe scaling based on available ingredients
- **📊 Nutrition Tracking**: Integration with nutrition databases for complete meal analysis

## 🚀 Quick Start

### Prerequisites

- **Node.js** (version 18 or higher)
- **A local model server**, such as [Ollama](https://ollama.com) (`ollama pull llama3.1:8b`)
- **Optional, for cloud providers only** - an API key:
  - **Google Gemini API Key** - Get one from [Google AI Studio](https://ai.studio.google.com/)
  - **xAI Grok API Key** - Get one from [xAI Console](https://console.x.ai/)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/thermomix-recipe-genius.git
   cd thermomix-recipe-genius
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

5. **Create an account and generate**
   - "Local AI" is preselected and needs no key
   - To use a cloud provider instead, open Profile → Settings, choose it, enter its key and click "Test API"

## 🏠 Use your own local AI

The browser asks the app's own dev server, which forwards the request to your model server. No CORS setup is needed. To change the server or model, copy `.env.example` to `.env.local` and restart `npm run dev`:

| Variable | Default | What it sets |
|----------|---------|--------------|
| `LLM_BASE_URL` | `http://localhost:11434/v1` | Base URL of the server, including `/v1` |
| `LLM_MODEL` | `llama3.1:8b` | Model name, as the server lists it |
| `LLM_API_KEY` | (none) | Only if your server asks for one. It stays on the dev server |

| Server | `LLM_BASE_URL` |
|--------|----------------|
| Ollama | `http://localhost:11434/v1` |
| LM Studio | `http://localhost:1234/v1` |
| vLLM | `http://localhost:8000/v1` |

The app was tested against Ollama. LM Studio and vLLM offer the same API but were not tested.

**Another machine on your network:** set `LLM_BASE_URL=http://<ai-server-ip>:11434/v1`. Ollama listens only on its own machine unless you set `OLLAMA_HOST=0.0.0.0` on that server. These servers have no authentication, so use them on trusted networks only.

**Who can reach your model:** the dev server listens on your network, so anyone who can open the app can generate with your model. Only chat completions are forwarded.

**Static hosting (no dev server):** `npm run build` output has nothing to forward requests. Set `VITE_LLM_BASE_URL` to the server's address before building. The browser then calls it directly, so the server must allow your page's origin (on Ollama, set `OLLAMA_ORIGINS`), and it must not require a key. An HTTPS page cannot call a plain HTTP server, apart from `localhost` in some browsers. `npm run preview` does forward requests, like `npm run dev`.

The app never switches to a cloud provider on its own. If the server cannot be reached, you see an error naming the address and the variable to set. Accounts created before this option keep the default provider they chose.

## 📖 Usage

### 🎯 Weight-Based Recipe Generation
This fork specializes in **precision weight measurements** using the Thermomix's built-in digital scale:

- **All solid ingredients** measured in **grams** (e.g., "200g flour", "150g butter")
- **Liquids** measured in **milliliters** when weight isn't practical
- **Scale utilization** emphasized in cooking instructions
- **Professional precision** for consistent results

### Generating a New Recipe
1. Click on the "Generate Recipe" tab
2. Enter a description with weight expectations (e.g., "Chocolate cake with 200g flour and 150g sugar")
3. Select your AI provider (Local AI, Gemini or Grok)
4. Click "Create Recipe"
5. Get a weight-optimized Thermomix recipe with precise measurements

### Converting an Existing Recipe
1. Click on the "Convert Recipe" tab
2. Paste either:
   - The full text of a recipe (with cups/tablespoons)
   - A URL to a recipe webpage
3. Click "Create Recipe"
4. Receive a weight-based Thermomix adaptation with gram measurements

### Managing API Keys
- Go to Profile → Settings
- Choose between Gemini and Grok providers (Local AI needs no key)
- Enter your API key for the selected provider
- Use "Test API" to verify functionality
- Switch providers anytime for comparison

### AI Provider Comparison

| Feature | Google Gemini | xAI Grok |
|---------|---------------|----------|
| **Model** | Gemini 1.5 Pro | Grok-2-1212 |
| **Response Format** | Native JSON | Markdown-wrapped JSON* |
| **Creativity** | Structured, consistent | More creative variations |
| **Setup** | [Google AI Studio](https://ai.studio.google.com/) | [xAI Console](https://console.x.ai/) |
| **Cost** | Pay-per-use | Pay-per-use |
| **Best For** | Reliable, structured recipes | Innovative recipe ideas |

*Grok responses are automatically parsed to extract JSON from markdown formatting.

## 🛠️ Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build locally

### Project Structure

```
thermomix-recipe-genius/
├── components/           # React components
│   ├── Icons.tsx        # SVG icon components
│   ├── LoadingSpinner.tsx # Loading animation
│   ├── RecipeDisplay.tsx # Recipe display component
│   ├── LoginForm.tsx    # User authentication
│   ├── Profile.tsx      # User profile management
│   └── SettingsModal.tsx # API key settings
├── services/            # API services
│   ├── aiService.ts     # Multi-provider AI integration (local, Gemini, Grok)
│   ├── authService.ts   # User authentication & storage
│   └── geminiService.ts # Legacy Gemini service
├── types.ts            # TypeScript type definitions
├── App.tsx             # Main application component
├── index.tsx           # Application entry point
└── index.html          # HTML template
```

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `LLM_BASE_URL` | Local model server, including `/v1` | No |
| `LLM_MODEL` | Local model name | No |
| `LLM_API_KEY` | Key for the local server, if it needs one | No |
| `VITE_LLM_BASE_URL` | Model server the browser calls directly (static builds) | No |

Cloud API keys are entered in the app (Profile → Settings), not in environment variables.

## 🔧 Configuration

The app uses structured output from both AI providers to ensure consistent recipe formatting. The schema includes:
- Recipe title and description
- Servings and total time
- Ingredient list with amounts
- Step-by-step instructions with Thermomix settings

### AI Provider Selection
- **Default Provider**: Local AI (can be changed in Profile → Settings)
- **Provider Switching**: Change providers anytime without restarting the app
- **API Key Management**: Store separate keys for each provider securely in your profile
- **No automatic fallback**: If one provider fails, you decide whether to switch

## 🚀 Deployment

### Build for Production

```bash
npm run build
```

The built files will be in the `dist/` directory, ready for deployment to any static hosting service.

### Environment Setup for Production

For a static build, see **Static hosting** under [Use your own local AI](#-use-your-own-local-ai). Cloud keys are entered by each user in the app.

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## ⚠️ Important Notes

- **API Key Security**: Never commit your actual Gemini API key to version control. Use `.env.local` and ensure it's in `.gitignore`.
- **AI Limitations**: Recipes are generated by AI and should be reviewed for safety and accuracy before use.
- **Thermomix Compatibility**: Recipes are optimized for TM6 but may work on other models with adjustments.

## 🆘 Troubleshooting

### Common Issues

**"Cannot reach the model server"**
- Check that the server is running and that `LLM_BASE_URL` in `.env.local` is correct
- Restart the development server after changing it

**Build fails**
- Ensure Node.js version 18+
- Run `npm install` to ensure all dependencies are installed

**Recipes not generating**
- Local AI: check the model is installed on the server (`ollama list`)
- Cloud providers: verify your API key is valid and has quota remaining

## 🙏 Acknowledgments

- Powered by [Google Gemini AI](https://ai.google.dev/)
- Built with [React](https://reactjs.org/) and [Vite](https://vitejs.dev/)
- Styled with [Tailwind CSS](https://tailwindcss.com/)

---

Made with ❤️ for Thermomix enthusiasts
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Start a local model server (see [Use your own local AI](#-use-your-own-local-ai)), or add a cloud key in the app
3. Run the app:
   `npm run dev`
