# System Architecture

## 1. Architecture Direction

- Modular Frontend Architecture
- Engine-first Development
- Separation of Concerns
- Local-first Architecture
- Client-side Processing
- Event-driven Rendering
- Dependency Inversion
- No Backend

ใช้ Feature-based Architecture ร่วมกับ Independent Simulation Engine โดยไม่เพิ่มความซับซ้อนของ Clean Architecture เกินความจำเป็น

## 2. High-level Architecture

```mermaid
flowchart TD
    UI[React Application] --> Features[Feature Modules]
    Features --> Service[Simulation Service]
    Service --> Worker[Web Worker / Comlink]
    Worker --> Engine[Simulation Engine]

    Engine --> RNG[Random Engine]
    Engine --> Models[Game Models]
    Engine --> Math[Mathematical Engine]
    Engine --> Stats[Statistics Engine]

    Service --> State[Zustand State]
    State --> UI
    State --> Renderer[PixiJS Renderer]
    State --> Charts[ECharts]

    Features --> Repository[Local Repository]
    Repository --> DB[IndexedDB / Dexie]

    Renderer --> GSAP[GSAP Animation]
    UI --> Motion[Motion / CSS]
```

## 3. Architecture Layers

### Presentation Layer

รับผิดชอบการแสดงผลและการโต้ตอบกับผู้ใช้

- React Components
- Pages & Layouts
- UI Components
- Forms
- User Interaction
- Responsive Design
- Internationalization

### Feature Layer

จัดการ Use Case ของแต่ละฟีเจอร์

- Simulation Lab
- Behind the Game
- Fairness Lab
- Long-term Simulation
- Financial Impact
- Experiment History
- Knowledge Center
- Settings

### Application Layer

ประสานงานระหว่าง Feature, Engine, Worker และ Storage

- Simulation Service
- Experiment Service
- Worker Client
- Report Service
- Import / Export Service
- State Management

### Engine Layer

รับผิดชอบ Core Business Logic และการคำนวณทั้งหมด

- Random Engine
- Game Models
- Mathematical Engine
- Simulation Runner
- Virtual Balance
- Statistics Engine
- Fairness Analysis

Engine ต้องไม่ขึ้นกับ React, PixiJS, Zustand, IndexedDB หรือ Browser API

### Rendering Layer

รับผิดชอบการแสดงภาพและ Animation ของผลลัพธ์

- PixiJS Scenes
- Sprites
- Textures
- GSAP Timelines
- Rendering Lifecycle
- Asset Management

Rendering Layer รับผลลัพธ์จาก Engine เท่านั้น และไม่มีสิทธิ์เปลี่ยนผลลัพธ์ของการทดลอง

### Infrastructure Layer

รับผิดชอบการเชื่อมต่อกับระบบภายนอก Core Logic

- IndexedDB / Dexie
- Repository Implementations
- Web Workers
- Browser Storage
- Service Worker
- File System Integration
- Import / Export Adapters

## 4. Project Structure

```text
mindslot888/
├── public/
│   ├── assets/
│   ├── locales/
│   └── icons/
│
├── src/
│   ├── app/
│   │   ├── routes/
│   │   ├── layouts/
│   │   └── providers/
│   │
│   ├── features/
│   │   ├── simulation-lab/
│   │   ├── behind-the-game/
│   │   ├── fairness-lab/
│   │   ├── long-term-simulation/
│   │   ├── financial-impact/
│   │   ├── experiment-history/
│   │   ├── knowledge-center/
│   │   └── settings/
│   │
│   ├── engine/
│   │   ├── core/
│   │   ├── rng/
│   │   ├── mathematics/
│   │   ├── models/
│   │   │   ├── slot/
│   │   │   └── lottery/
│   │   ├── simulation/
│   │   ├── statistics/
│   │   ├── balance/
│   │   └── fairness/
│   │
│   ├── rendering/
│   │   ├── pixi/
│   │   ├── scenes/
│   │   ├── sprites/
│   │   ├── animations/
│   │   └── assets/
│   │
│   ├── services/
│   ├── workers/
│   ├── stores/
│   │
│   ├── storage/
│   │   ├── database/
│   │   ├── repositories/
│   │   └── migrations/
│   │
│   ├── shared/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── utils/
│   │   ├── types/
│   │   ├── schemas/
│   │   └── constants/
│   │
│   ├── styles/
│   └── main.tsx
│
├── tests/
├── docs/
└── package.json
```

## 5. Simulation Execution Flow

1. ผู้ใช้กำหนด Experiment Configuration
2. Application Layer ตรวจสอบ Configuration ด้วย Zod
3. Simulation Service ส่งงานไปยัง Web Worker
4. Simulation Engine ประมวลผล
5. Statistics Engine รวบรวมผลลัพธ์
6. Worker ส่ง Progress และ Result กลับมา
7. Zustand อัปเดต Application State
8. React, PixiJS และ ECharts แสดงผล
9. Local Repository บันทึก Experiment Result

## 6. Rendering Architecture

### Interactive Simulation

- Engine คำนวณผลลัพธ์ก่อน
- Renderer รับผลลัพธ์ที่คำนวณแล้ว
- PixiJS และ GSAP แสดง Animation ตามผลลัพธ์
- รองรับการข้าม Animation
- Rendering ไม่ควบคุม RNG หรือ Probability

### Batch Simulation

- ประมวลผลภายใน Web Worker
- ไม่มีการ Render แต่ละรอบ
- ส่ง Progress แบบเป็นช่วง
- ส่งเฉพาะข้อมูลสรุปและข้อมูลที่จำเป็นสำหรับ Chart
- รองรับการยกเลิกการประมวลผล

## 7. State Management

### Global State — Zustand

- Application Settings
- Active Experiment
- Simulation Status
- Simulation Progress
- Current Result
- UI Preferences

### Local State — React

- Form State
- Modal State
- Temporary UI State
- Component Interaction State

### Persistent State — IndexedDB

- Experiment Configuration
- Experiment History
- Statistical Summary
- Saved Reports
- Engine Version
- Random Seed

ไม่จัดเก็บข้อมูลผลลัพธ์จำนวนมากใน Zustand โดยไม่จำเป็น

## 8. Worker Architecture

- Main Thread รับผิดชอบ UI และ Rendering
- Web Worker รับผิดชอบ Simulation และ Statistical Analysis
- ใช้ Comlink สำหรับ Worker Communication
- รองรับ Progress Reporting
- รองรับ Cancellation
- ป้องกันผลลัพธ์จากงานเก่าทับงานใหม่
- จำกัดความถี่ของ Progress Updates
- ใช้ Transferable Objects เมื่อเหมาะสม
- จัดการ Worker Lifecycle

เริ่มต้นด้วย Simulation Worker หนึ่งตัว ก่อนพิจารณา Worker Pool จากผล Benchmark

## 9. Local Storage Architecture

### IndexedDB

- Experiments
- Experiment Results
- Saved Configurations
- Reports

### localStorage

- Theme
- Language
- UI Preferences

### Cache Storage

- Application Assets
- Images
- Fonts
- Offline Resources

### Storage Principles

- Repository Pattern
- Schema Versioning
- Data Migration
- Data Validation
- Storage Quota Awareness
- Manual Export / Import
- Clear Local Data

## 10. Dependency Rules

- Engine ไม่ขึ้นกับ Layer อื่น
- Rendering ไม่ควบคุม Simulation Logic
- Features ไม่เข้าถึง IndexedDB โดยตรง
- Components ไม่คำนวณ Business Logic ที่ซับซ้อน
- Workers ใช้งาน Engine ผ่าน Public API
- Shared Modules ต้องไม่ขึ้นกับ Feature Modules
- หลีกเลี่ยง Circular Dependencies
- ใช้ Dependency Injection เฉพาะจุดที่มีประโยชน์

## 11. Performance Architecture

- Route-based Code Splitting
- Lazy Loading Game Models
- Lazy Loading PixiJS Scenes
- Web Worker Processing
- Statistical Data Aggregation
- Chart Data Downsampling
- Asset Lazy Loading
- Texture Reuse
- Resource Disposal
- Pause Rendering When Hidden
- IndexedDB Batch Operations
- Memory Usage Monitoring

## 12. Security & Privacy

- No Authentication
- No Personal Data Collection
- No Real-money Transactions
- Local Data Processing
- Validate Imported Files
- Limit Import File Size
- Sanitize User-generated Content
- Content Security Policy
- Dependency Security Checks
- No Hidden Outcome Manipulation

## 13. Testing Architecture

- Engine Unit Tests
- Statistical Validation Tests
- Game Model Tests
- Worker Communication Tests
- Repository Integration Tests
- Data Migration Tests
- Performance Benchmarks

ให้ความสำคัญกับความถูกต้องของผลลัพธ์ การทดลองซ้ำได้ และความสอดคล้องทางสถิติ

## 14. Deployment Architecture

- GitHub Repository
- GitHub Actions — Lint, Type Check, Tests
- Cloudflare Pages — Static Web Hosting
- Preview Deployment
- Production Deployment
- Service Worker — Offline Support

## 15. Architecture Decision

ไม่จำเป็นต้องใช้:

- Monorepo
- Microservices
- Backend API
- Remote Database
- Event Bus Framework
- Dependency Injection Framework
- WebAssembly ตั้งแต่เริ่มต้น

สามารถแยก Simulation Engine เป็น Independent Package ในอนาคต หากต้องนำกลับไปใช้ในโปรเจกต์อื่น
