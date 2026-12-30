# Technical Stack

## 1. Technology Direction

- Web Application
- Single Page Application (SPA)
- Local-first
- Client-side Processing
- Offline-capable
- Serverless Hosting
- No Authentication
- No Backend Required for MVP

## 2. Core Technology Stack

| Category             | Technology              |
| -------------------- | ----------------------- |
| Language             | TypeScript              |
| Frontend             | React                   |
| Build Tool           | Vite                    |
| Styling              | Tailwind CSS v4         |
| UI Components        | shadcn/ui + Radix UI    |
| Routing              | React Router            |
| State Management     | Zustand                 |
| Data Validation      | Zod                     |
| Local Database       | IndexedDB + Dexie.js    |
| Icons                | Lucide React            |
| Animation            | Motion                  |
| Internationalization | i18next + react-i18next |
| Package Manager      | pnpm                    |

## 3. Simulation & Mathematical Stack

| Category              | Technology                    |
| --------------------- | ----------------------------- |
| Simulation Engine     | Pure TypeScript               |
| Seeded RNG            | seedrandom                    |
| Mathematics           | Native JavaScript Math        |
| Statistical Analysis  | simple-statistics             |
| Decimal Precision     | decimal.js                    |
| Background Processing | Web Workers                   |
| Worker Communication  | Comlink                       |
| Data Processing       | Typed Arrays (when necessary) |

### Engine Requirements

- แยก Simulation Engine ออกจาก React
- ไม่ผูกกับ Browser API โดยตรง
- รองรับ Deterministic Simulation
- รองรับ Web Workers
- รองรับการทดสอบโดยไม่ต้องเปิด Browser
- สามารถนำ Engine ไปใช้กับโปรเจกต์อื่นได้
- ใช้ Integer Minor Units สำหรับคำนวณเงินจำลอง

## 4. Data Visualization

| Category                    | Technology      |
| --------------------------- | --------------- |
| Charting Library            | Apache ECharts  |
| Statistical Charts          | Apache ECharts  |
| Probability Visualization   | SVG / ECharts   |
| Large Dataset Visualization | Canvas          |
| Data Aggregation            | Pure TypeScript |

### Supported Visualization

- Line Chart
- Bar Chart
- Histogram
- Scatter Plot
- Box Plot
- Heatmap
- Probability Distribution
- Cumulative Profit/Loss Chart
- Bankroll Timeline

## 5. Local-first & Offline

- IndexedDB สำหรับจัดเก็บ Experiment History และ Configuration
- localStorage สำหรับ Application Preferences
- Dexie.js สำหรับจัดการ IndexedDB
- vite-plugin-pwa สำหรับ Offline Support
- Service Worker สำหรับ Application Asset Caching
- JSON Import / Export
- IndexedDB Schema Migration

## 6. Import / Export

| Format        | Technology           |
| ------------- | -------------------- |
| JSON          | Native JavaScript    |
| CSV           | Native JavaScript    |
| Chart Image   | ECharts Image Export |
| Report Image  | html-to-image        |
| File Download | Blob API             |

## 7. Testing Stack

| Category                | Technology            |
| ----------------------- | --------------------- |
| Unit Testing            | Vitest                |
| Statistical Testing     | Vitest                |
| React Component Testing | React Testing Library |
| Performance Benchmark   | Vitest Bench          |
| Mocking                 | Vitest Mock           |
| Type Checking           | TypeScript            |

### Testing Focus

- Simulation Engine Accuracy
- Probability Distribution
- Expected Value & RTP
- Deterministic RNG
- Virtual Balance Calculation
- Statistical Aggregation
- Edge Cases
- Performance

ให้ความสำคัญกับ Engine Testing มากกว่า UI Testing

## 8. Code Quality

- ESLint
- Prettier
- TypeScript Strict Mode
- GitHub Actions
- Conventional Commits
- Modular Architecture
- Dependency Management

## 9. Hosting & Deployment

| Category       | Technology                         |
| -------------- | ---------------------------------- |
| Hosting        | Github Page                        |
| CDN            | Cloudflare                         |
| CI/CD          | GitHub Actions                     |
| Source Control | GitHub                             |
| Environments   | Development / Preview / Production |

ไม่จำเป็นต้องใช้ Cloudflare Workers, Database Server หรือ API Server สำหรับ MVP

## 10. Optional Future Technologies

- WebAssembly — หาก Simulation Engine มีข้อจำกัดด้าน Performance
- OPFS — สำหรับจัดเก็บข้อมูลขนาดใหญ่

พิจารณาเพิ่มเมื่อมี Requirement หรือ Benchmark รองรับเท่านั้น

## 11. Technical Constraints

- No Backend for MVP
- No Authentication
- No External Database
- No Real-money Processing
- No Gambling Platform Integration
- No Unnecessary External APIs
- Offline-capable
- Mobile & Desktop Support
- Privacy-first

## 12. Final Stack

React + TypeScript + Vite
Tailwind CSS v4 + shadcn/ui
React Router + Zustand + Zod
Pure TypeScript Simulation Engine
Web Workers + Comlink
seedrandom + simple-statistics
Apache ECharts
IndexedDB + Dexie.js
Vitest
Github Pages
pnpm

## Animation & Rendering Stack

| Category                  | Technology        |
| ------------------------- | ----------------- |
| 2D Rendering              | PixiJS v8         |
| React Integration         | @pixi/react       |
| Animation Timeline        | GSAP              |
| UI Animation              | Motion            |
| Micro-interactions        | CSS Animations    |
| Chart Animation           | Apache ECharts    |
| Interactive Illustrations | Rive (Optional)   |
| Vector Animation          | Lottie (Optional) |

### Animation Architecture

- React — Application UI
- PixiJS — Simulation Rendering
- GSAP — Complex Animation Sequences
- Motion — UI Transitions
- ECharts — Data Visualization
- Simulation Engine — Mathematical Logic

### Rendering Principles

- แยก Simulation Logic ออกจาก Rendering Logic
- Animation ต้องไม่ส่งผลต่อผลลัพธ์จาก Simulation Engine
- รองรับ Skip Animation
- รองรับ Reduced Motion
- รองรับ Responsive Canvas
- หยุด Rendering เมื่อไม่ได้แสดงผล
- จัดการ Texture และ Asset Memory
- รองรับ Hardware Acceleration
- Bulk Simulation ต้องทำงานได้โดยไม่ต้อง Render
- ไม่ใช้ Animation ที่ฉลองการขาดทุนหรือกระตุ้นให้พนันต่อ
