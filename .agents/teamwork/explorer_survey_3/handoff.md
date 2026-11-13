# Survey Investigation Report: Backend python_service & AI Microservice

**Explorer**: Survey Explorer 3  
**Working Directory**: `d:/HK 1(2025-2026)/TuyenDung/.agents/teamwork/explorer_survey_3`  
**Target Subsystem**: `d:/HK 1(2025-2026)/TuyenDung/python_service`  
**Milestone**: M1_SURVEY (Preparing for M2 AI Microservice Implementation)  
**Date**: 2026-10-05  

---

## 1. Observation

### 1.1 Filesystem Structure & Missing Artifacts
- Direct inspection of `d:/HK 1(2025-2026)/TuyenDung/python_service`:
  - Contains only two items:
    1. `app_cv.py` (18,454 bytes, 470 lines)
    2. `venv/` (Virtual environment folder)
  - **CRITICAL**: No `requirements.txt` exists in `python_service`.
  - **CRITICAL**: No `.env` or `.env.example` file exists in `python_service` or anywhere in the workspace.
  - The root `.gitignore` contains `BE/.vs`, `FE/job-finder/node_modules/`, but does NOT track or ignore `python_service/venv` or `python_service/.env`.

### 1.2 Python Environment & Installed Packages
- Python binary: `d:/HK 1(2025-2026)/TuyenDung/python_service/venv/Scripts/python.exe`
  - Version: Python 3.12.0
- Executed `& "d:/HK 1(2025-2026)/TuyenDung/python_service/venv/Scripts/python.exe" -m pip list`:
  ```
  Package      Version
  ------------ -------
  blinker      1.9.0
  click        8.3.1
  colorama     0.4.6
  Flask        3.1.3
  itsdangerous 2.2.0
  Jinja2       3.1.6
  MarkupSafe   3.0.3
  pip          23.2.1
  Werkzeug     3.1.6
  ```
- Executed `& "python.exe" app_cv.py`:
  ```
  Traceback (most recent call last):
    File "D:\HK 1(2025-2026)\TuyenDung\python_service\app_cv.py", line 23, in <module>
      import google.generativeai as genai
  ModuleNotFoundError: No module named 'google'
  ```
- Executed test import for `flask_cors`:
  ```
  ModuleNotFoundError: No module named 'flask_cors'
  ```
- Direct observation: `google-generativeai`, `reportlab`, `flask-cors`, and `python-dotenv` are **NOT** installed in `python_service/venv`. The service is currently inoperable until dependencies are installed.

### 1.3 Environment Variables & API Key
- Executed PowerShell checks for `GEMINI_API_KEY`:
  - Current process scope: `$env:GEMINI_API_KEY` is NOT set.
  - Windows User scope: `[System.Environment]::GetEnvironmentVariable("GEMINI_API_KEY", "User")` is empty.
  - Windows Machine scope: `[System.Environment]::GetEnvironmentVariable("GEMINI_API_KEY", "Machine")` is empty.
- In `app_cv.py`:
  - Line 38: `GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")`
  - Line 39-43:
    ```python
    if GEMINI_API_KEY:
        genai.configure(api_key=GEMINI_API_KEY)
    else:
        print("[CẢNH BÁO] Chưa set GEMINI_API_KEY!")
    ```
  - `python-dotenv` is **NOT** imported or invoked. Even if a developer creates a `.env` file, `app_cv.py` will not read it unless explicitly configured with `from dotenv import load_dotenv; load_dotenv()`.

### 1.4 CORS Configuration
- In `app_cv.py`:
  - Line 36: `app = Flask(__name__)`
  - There is zero CORS configuration. Neither `flask_cors` nor custom `@app.after_request` headers are defined.
  - Port 5000 is checked via `Get-NetTCPConnection -LocalPort 5000` (service is currently not running).
  - The frontend (`FE/job-finder`) runs on `http://localhost:3000` (via `react-scripts start`).
  - Without CORS headers, any direct browser `fetch()` or `axios.post()` to `http://127.0.0.1:5000/api/...` will fail due to browser CORS preflight blocking (`OPTIONS` 405 / No `Access-Control-Allow-Origin`).

### 1.5 Existing Endpoints in `app_cv.py`
1. `GET /health` (Lines 447-455):
   - Returns `{ "status": "ok", "service": "CV AI Service", "ai_provider": "Google Gemini", "gemini_key_set": bool(GEMINI_API_KEY) }`.
   - Lightweight and functional for checking service liveness.
2. `POST /api/process-cv` (Lines 302-377):
   - Accepts JSON payload:
     `{ fullName, email, phone, targetRole, summary, skills, experience, education, certifications }`
   - Invokes `call_gemini()` using model `gemini-2.0-flash`, `temperature=0.4`, `max_output_tokens=2048`.
   - Prompt requests: `cv_score` (0-100), `improved_summary`, `content_suggestions`, `missing_skills` (with `skill`, `importance`, `reason`), `strengths`, and `overall_feedback`.
   - Response structure:
     ```json
     {
       "status": "success",
       "candidate": { "name": "...", "email": "...", "targetRole": "..." },
       "analysis": {
         "cv_score": 85,
         "improved_summary": "...",
         "content_suggestions": [...],
         "missing_skills": [...],
         "strengths": [...],
         "overall_feedback": "..."
       }
     }
     ```
   - Observed JSON parsing bug in `extract_json(raw)` (Lines 58-62):
     ```python
     def extract_json(raw: str) -> dict:
         raw = re.sub(r"^```(?:json)?\s*", "", raw)
         raw = re.sub(r"\s*```$", "", raw)
         return json.loads(raw)
     ```
     Because `^` matches only the start of string, if Gemini prefixes the JSON with markdown text (e.g. "Dưới đây là kết quả phân tích JSON:\n```json\n..."), the regex fails, and `json.loads` throws `JSONDecodeError`.
3. `POST /api/generate-pdf` (Lines 382-443):
   - Calls Gemini for suggestions, then invokes `build_cv_pdf(data, ai_suggestions)` using ReportLab, encodes to base64.
   - Note: ReportLab uses standard Helvetica font which does not support Vietnamese diacritics natively. However, project requirement R5 explicitly dictates client-side high-fidelity PDF export (browser print/vector rendering).

### 1.6 Missing Endpoints for R4
- R4 explicitly requires:
  - Integration with `http://127.0.0.1:5000/api/process-cv`.
  - Addition of endpoint `POST /api/ai/improve-text` (for the floating toolbar "AI Viết lại" sparkle feature).
  - CORS support.
  - Smooth frontend fallback / demo AI responses if the Python service is offline.
- Currently, `POST /api/ai/improve-text` DOES NOT EXIST in `app_cv.py`.

### 1.7 Frontend Status in `FE/job-finder`
- In `FE/job-finder/src/services`:
  - Contains `api.js`, `applicationService.js`, `authService.js`, `jobService.js`.
  - `api.js` points to `REACT_APP_API_BASE_URL || 'https://localhost:7099/api'` (the ASP.NET Core backend) and has an interceptor that redirects to `/login` on 401.
  - There is currently NO `cvAiService.js` in frontend to talk to `http://127.0.0.1:5000`.

---

## 2. Logic Chain

1. **Service Inoperability**:
   - Observation 1.2 shows `ModuleNotFoundError: No module named 'google'` when running `app_cv.py`.
   - Therefore, the service cannot run until `google-generativeai` and `reportlab` are installed.
   - Adding a formal `requirements.txt` containing all required packages (`Flask`, `flask-cors`, `google-generativeai`, `python-dotenv`, `reportlab`) is the prerequisite for running and maintaining the service.

2. **CORS Blocker**:
   - Observation 1.4 confirms no CORS configuration in `app_cv.py`.
   - Browser security policies forbid cross-origin POST requests between `http://localhost:3000` (React) and `http://127.0.0.1:5000` (Flask) unless the server returns `Access-Control-Allow-Origin`.
   - Preflight `OPTIONS` requests from React will fail immediately.
   - Therefore, `flask-cors` must be installed and initialized in `app_cv.py`, along with explicit `@app.after_request` headers.

3. **Environment & Key Configuration**:
   - Observation 1.3 shows `GEMINI_API_KEY` is not in environment variables and `.env` is absent.
   - Without `python-dotenv`, setting keys in a `.env` file does nothing.
   - Therefore, `app_cv.py` must call `load_dotenv()` at startup, and a `.env.example` must be provided to guide users.

4. **Endpoint Design for R4 (`/api/ai/improve-text`)**:
   - Requirement R3 & R4 demand a floating toolbar "AI Viết lại" feature that rewrites highlighted text.
   - Observation 1.6 shows `/api/ai/improve-text` does not exist.
   - The endpoint must accept:
     `{ text: string, context?: string, tone?: string, targetRole?: string }`
   - It should prompt Gemini with specific ATS optimization guidelines, action verbs, and quantifiable metrics, and return:
     `{ status: "success", data: { original_text, improved_text, suggestions, keywords_added, explanation } }`.

5. **JSON Parsing Resilience**:
   - Observation 1.5 identified regex failure in `extract_json()` when Gemini includes introductory or trailing commentary.
   - Therefore, `extract_json()` must be updated to regex-extract `{...}` JSON blocks directly (`re.search(r"\{[\s\S]*\}", raw)`).

6. **Frontend Offline Fallback Architecture**:
   - The user or evaluator may run the frontend without having Python running or without a Gemini API key.
   - If AI requests fail hard with an exception, the UI breaks or freezes with loading spinners.
   - Therefore, a dedicated `FE/job-finder/src/services/cvAiService.js` must:
     a) Maintain a distinct Axios/Fetch client targeting `http://127.0.0.1:5000` with an 8-10 second timeout.
     b) Catch network errors, timeouts, and HTTP 500 errors gracefully.
     c) Fall back to local intelligent heuristic mocks (`mockCvAnalysis` and `mockImproveText`) that dynamically score the CV (0-100) and generate role-tailored suggestions.
     d) Mark responses with `isOfflineFallback: true` so the UI can display a non-intrusive status badge rather than an error banner.

---

## 3. Caveats

- **API Rate Limits / Quotas**: Google Gemini Free Tier (`gemini-2.0-flash`) has rate limits (e.g. 15 RPM). If multiple users or rapid testing occurs, 429 Too Many Requests could be returned by Google API. The backend and frontend must treat 429 as a fallback trigger.
- **Python Version Compatibility**: Python 3.12 is verified in `python_service/venv`. `google-generativeai>=0.8.0` is compatible with Python 3.12 on Windows.
- **ASP.NET Core Proxy vs Direct Connection**: In `BE/DoAnTotNghiep/DoAnTotNghiep/Controllers/users/CvController.cs`, there was a draft route `POST api/cv/generate` forwarding to `http://127.0.0.1:5000/process`. However, the authoritative project specifications (`ORIGINAL_REQUEST.md § R4` and `CV_BUILDER_PLAN.md`) specify direct frontend connection to `python_service` on port 5000 with CORS and frontend fallback. The direct route is cleaner and eliminates backend dependency for the CV builder studio.

---

## 4. Conclusion

The `python_service` codebase has a clean initial structure in `app_cv.py`, but requires targeted additions before it can fulfill Milestone M2 and R4:
1. Provide `requirements.txt` with required dependencies: `Flask`, `flask-cors`, `google-generativeai`, `python-dotenv`, `reportlab`.
2. Provide `.env.example` and add `dotenv.load_dotenv()` to `app_cv.py`.
3. Enable CORS via `flask-cors` and `@app.after_request` headers for all `/api/*` endpoints.
4. Implement `POST /api/ai/improve-text` with prompt engineering for professional tone, action verbs, and ATS keywords.
5. Upgrade `extract_json()` in `app_cv.py` with greedy JSON block matching.
6. Provide an in-service fallback in `app_cv.py` when `GEMINI_API_KEY` is not configured, returning simulated AI responses instead of crashing with HTTP 500.
7. Implement `FE/job-finder/src/services/cvAiService.js` on the frontend with timeout handling and heuristic fallback.

### Detailed Proposals & Code Specifications

#### Artifact 1: Proposed `python_service/requirements.txt`
```txt
Flask>=3.1.0
flask-cors>=4.0.0
google-generativeai>=0.8.0
python-dotenv>=1.0.0
reportlab>=4.0.0
```

#### Artifact 2: Proposed `python_service/.env.example`
```env
# Google Gemini API Key (Get at https://aistudio.google.com/)
GEMINI_API_KEY=AIzaSy...
PORT=5000
FLASK_ENV=development
```

#### Artifact 3: Proposed Implementation in `python_service/app_cv.py`
```python
# --- Header / Imports ---
import os
import io
import re
import json
import base64
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

# Load .env file if present
load_dotenv()

import google.generativeai as genai

app = Flask(__name__)
# Enable CORS for all frontend origins
CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
else:
    print("[CẢNH BÁO] Chưa set GEMINI_API_KEY! Service sẽ hoạt động ở chế độ Demo Fallback nếu API được gọi.")

@app.after_request
def add_cors_headers(response):
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"
    return response

# Robust JSON extractor
def extract_json(raw: str) -> dict:
    match = re.search(r"\{[\s\S]*\}", raw)
    if match:
        return json.loads(match.group(0))
    clean = re.sub(r"^```(?:json)?\s*", "", raw.strip(), flags=re.MULTILINE)
    clean = re.sub(r"\s*```$", "", clean.strip(), flags=re.MULTILINE)
    return json.loads(clean)

# New Endpoint: /api/ai/improve-text
@app.route('/api/ai/improve-text', methods=['POST', 'OPTIONS'])
def improve_text():
    if request.method == 'OPTIONS':
        return jsonify({"status": "ok"}), 200

    try:
        data = request.get_json() or {}
        text = data.get("text", "").strip()
        if not text:
            return jsonify({"status": "error", "message": "Nội dung văn bản (text) không được để trống!"}), 400

        context = data.get("context", "Kinh nghiệm làm việc")
        tone = data.get("tone", "professional")
        target_role = data.get("targetRole", "Chuyên viên")

        if not GEMINI_API_KEY:
            # Smart rule-based fallback if no key
            improved = f"Đảm nhiệm và tối ưu hóa quy trình {text.lower() if not text.isupper() else text}, nâng cao hiệu suất làm việc."
            return jsonify({
                "status": "success",
                "is_fallback": True,
                "data": {
                    "original_text": text,
                    "improved_text": improved,
                    "suggestions": [
                        improved,
                        f"• {text} — Định hướng kết quả và chuẩn hóa quy trình.",
                        f"Chủ trì thực hiện: {text}"
                    ],
                    "keywords_added": ["Tối ưu quy trình", "Hiệu suất"],
                    "explanation": "Đã thêm động từ hành động và cấu trúc định lượng (Chế độ mô phỏng)."
                }
            }), 200

        prompt = f"""
Bạn là chuyên gia tư vấn tuyển dụng và viết CV chuẩn ATS hàng đầu Việt Nam.
Nhiệm vụ: Viết lại và nâng cấp đoạn văn bản sau trong CV sao cho chuyên nghiệp, ấn tượng, tối ưu ATS.

=== ĐOẠN VĂN GỐC ===
"{text}"

=== BỐI CẢNH ===
- Mục trong CV: {context}
- Vị trí mục tiêu: {target_role}
- Phong cách mong muốn: {tone}

=== YÊU CẦU ===
1. Dùng động từ hành động mạnh mẽ (Action Verbs: Thiết kế, Tối ưu hóa, Điều phối, Đạt được,...).
2. Định lượng kết quả hoặc quy mô nếu có thể.
3. Bổ sung từ khóa chuyên ngành (ATS keywords) tự nhiên phù hợp {target_role}.
4. Trả về JSON THUẦN TÚY (không markdown fence):
{{
  "improved_text": "<Phiên bản hoàn chỉnh, tối ưu nhất>",
  "suggestions": [
    "<Gợi ý 1: Chuyên nghiệp & Đầy đủ>",
    "<Gợi ý 2: Ngắn gọn chuẩn Bullet point>",
    "<Gợi ý 3: Tập trung vào kết quả định lượng>"
  ],
  "keywords_added": ["<từ khóa 1>", "<từ khóa 2>"],
  "explanation": "<Nhận xét ngắn gọn 1 câu>"
}}
"""
        raw = call_gemini(prompt, max_tokens=1000)
        result = extract_json(raw)
        return jsonify({
            "status": "success",
            "is_fallback": False,
            "data": {
                "original_text": text,
                "improved_text": result.get("improved_text", text),
                "suggestions": result.get("suggestions", [text]),
                "keywords_added": result.get("keywords_added", []),
                "explanation": result.get("explanation", "")
            }
        }), 200

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500
```

#### Artifact 4: Proposed Frontend Client `FE/job-finder/src/services/cvAiService.js`
```javascript
import axios from 'axios';

const AI_BASE_URL = process.env.REACT_APP_AI_SERVICE_URL || 'http://127.0.0.1:5000';

const aiClient = axios.create({
  baseURL: AI_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Check AI Service Health
export const checkAiHealth = async () => {
  try {
    const res = await aiClient.get('/health', { timeout: 3000 });
    return { isOnline: true, keySet: Boolean(res.data?.gemini_key_set) };
  } catch (err) {
    return { isOnline: false, keySet: false };
  }
};

// Heuristic fallback for CV Scoring & Suggestions
const generateFallbackCvAnalysis = (cvData) => {
  let score = 60;
  if (cvData.fullName && cvData.email && cvData.phone) score += 10;
  if (cvData.summary && cvData.summary.length > 30) score += 10;
  if (Array.isArray(cvData.skills) && cvData.skills.length >= 4) score += 10;
  if (Array.isArray(cvData.experience) && cvData.experience.length >= 1) score += 10;

  const role = cvData.targetRole || 'Chuyên viên';
  const roleLower = role.toLowerCase();

  let missingSkills = [
    { skill: 'Kỹ năng giao tiếp & Thuyết trình', importance: 'Trung bình', reason: 'Quan trọng cho phối hợp liên phòng ban' },
    { skill: 'Quản lý dự án Agile / Scrum', importance: 'Cao', reason: 'Tiêu chuẩn ngành trong môi trường hiện đại' }
  ];

  if (roleLower.includes('frontend') || roleLower.includes('web')) {
    missingSkills = [
      { skill: 'TypeScript', importance: 'Cao', reason: 'Nâng cao độ tin cậy và cấu trúc code quy mô lớn' },
      { skill: 'Tailwind CSS / SASS', importance: 'Trung bình', reason: 'Tối ưu tốc độ phát triển giao diện responsive' },
      { skill: 'Jest / React Testing Library', importance: 'Cao', reason: 'Đảm bảo chất lượng qua unit test tự động' }
    ];
  } else if (roleLower.includes('backend') || roleLower.includes('node') || roleLower.includes('java')) {
    missingSkills = [
      { skill: 'Docker & Containerization', importance: 'Cao', reason: 'Đóng gói môi trường đồng nhất và CI/CD' },
      { skill: 'Redis Caching', importance: 'Trung bình', reason: 'Tối ưu hóa tốc độ truy vấn và chịu tải hệ thống' },
      { skill: 'Message Broker (RabbitMQ/Kafka)', importance: 'Cao', reason: 'Kiến trúc microservice bất đồng bộ' }
    ];
  }

  return {
    isOfflineFallback: true,
    cv_score: Math.min(score, 92),
    improved_summary: `Chuyên viên ${role} với nền tảng vững chắc và tinh thần trách nhiệm cao. Có khả năng làm việc độc lập và phối hợp nhóm hiệu quả, sẵn sàng thích ứng nhanh với công nghệ mới để mang lại giá trị thiết thực cho doanh nghiệp.`,
    content_suggestions: [
      { section: 'Kinh nghiệm làm việc', suggestion: 'Bổ sung các số liệu định lượng (ví dụ: tăng 20% hiệu suất, giảm 15% thời gian xử lý) để tăng tính thuyết phục.' },
      { section: 'Kỹ năng', suggestion: 'Phân loại kỹ năng theo nhóm: Chuyên môn kỹ thuật, Công cụ, và Kỹ năng mềm để nhà tuyển dụng dễ quét CV.' }
    ],
    missing_skills: missingSkills,
    strengths: [
      'Bố cục thông tin rõ ràng, mạch lạc',
      'Định hướng vị trí ứng tuyển cụ thể'
    ],
    overall_feedback: `Hồ sơ có nền tảng tốt cho vị trí ${role}. Việc bổ sung thêm các số liệu thành tích cụ thể và kỹ năng chuyên sâu sẽ giúp CV nổi bật hơn so với các ứng viên khác.`
  };
};

// Fallback for Text Improvement
const generateFallbackImprovedText = (text, context, tone, targetRole) => {
  const trimmed = text.trim();
  const polished = `Chủ trì xây dựng và tối ưu hóa: ${trimmed}. Đảm bảo chất lượng tiêu chuẩn và đúng tiến độ cam kết.`;
  return {
    isOfflineFallback: true,
    original_text: trimmed,
    improved_text: polished,
    suggestions: [
      polished,
      `• ${trimmed} — Nâng cao hiệu suất vận hành và tối ưu hóa quy trình.`,
      `Phát triển và hoàn thiện hạng mục: ${trimmed} đạt chuẩn yêu cầu.`
    ],
    keywords_added: ['Tối ưu hóa', 'Hiệu suất', 'Chuẩn hóa'],
    explanation: 'Đã bổ sung động từ hành động và cấu trúc chuẩn ATS (Chế độ mô phỏng ngoại tuyến).'
  };
};

// Process CV with AI
export const processCvWithAi = async (cvData) => {
  try {
    const response = await aiClient.post('/api/process-cv', cvData);
    if (response.data?.status === 'success' && response.data?.analysis) {
      return {
        ...response.data.analysis,
        isOfflineFallback: false,
      };
    }
    throw new Error(response.data?.message || 'Phản hồi không hợp lệ từ máy chủ AI');
  } catch (error) {
    console.warn('[cvAiService] AI service unavailable, using local heuristic fallback:', error.message);
    return generateFallbackCvAnalysis(cvData);
  }
};

// Improve Text with AI
export const improveTextWithAi = async (text, context = 'Kinh nghiệm làm việc', tone = 'professional', targetRole = '') => {
  try {
    const response = await aiClient.post('/api/ai/improve-text', {
      text,
      context,
      tone,
      targetRole,
    });
    if (response.data?.status === 'success' && response.data?.data) {
      return {
        ...response.data.data,
        isOfflineFallback: Boolean(response.data.is_fallback),
      };
    }
    throw new Error(response.data?.message || 'Lỗi xử lý câu văn');
  } catch (error) {
    console.warn('[cvAiService] AI service text rewrite unavailable, using local heuristic fallback:', error.message);
    return generateFallbackImprovedText(text, context, tone, targetRole);
  }
};
```

---

## 5. Verification Method

### 5.1 Python Environment & Dependency Verification
Run the following PowerShell commands to install and verify dependencies:
```powershell
# 1. Activate environment and install dependencies
cd "d:\HK 1(2025-2026)\TuyenDung\python_service"
& ".\venv\Scripts\python.exe" -m pip install flask flask-cors google-generativeai python-dotenv reportlab

# 2. Verify all required modules import cleanly
& ".\venv\Scripts\python.exe" -c "import flask, flask_cors, google.generativeai, dotenv, reportlab; print('ALL DEPENDENCIES OK')"
```
*Expected Output*: `ALL DEPENDENCIES OK`

### 5.2 Service Launch & Health Verification
```powershell
# In terminal:
& "d:/HK 1(2025-2026)/TuyenDung/python_service/venv/Scripts/python.exe" "d:/HK 1(2025-2026)/TuyenDung/python_service/app_cv.py"

# In separate terminal / PowerShell test:
Invoke-RestMethod -Uri "http://127.0.0.1:5000/health" -Method Get
```
*Expected Output*:
```json
{
  "ai_provider": "Google Gemini",
  "gemini_key_set": false,
  "service": "CV AI Service",
  "status": "ok"
}
```

### 5.3 CORS Preflight Verification
```powershell
# Test OPTIONS preflight request
$res = Invoke-WebRequest -Uri "http://127.0.0.1:5000/api/ai/improve-text" -Method Options -Headers @{
  "Origin" = "http://localhost:3000"
  "Access-Control-Request-Method" = "POST"
  "Access-Control-Request-Headers" = "Content-Type"
}
$res.Headers["Access-Control-Allow-Origin"]
```
*Expected Output*: `*` or `http://localhost:3000`

### 5.4 Endpoint Verification for `/api/ai/improve-text`
```powershell
$body = @{
  text = "Làm việc tại công ty về frontend react"
  context = "Kinh nghiệm làm việc"
  tone = "professional"
  targetRole = "Frontend Developer"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://127.0.0.1:5000/api/ai/improve-text" -Method Post -Body $body -ContentType "application/json"
```
*Expected Output*:
```json
{
  "status": "success",
  "data": {
    "original_text": "Làm việc tại công ty về frontend react",
    "improved_text": "...",
    "suggestions": [ ... ],
    "keywords_added": [ ... ],
    "explanation": "..."
  }
}
```

### 5.5 Endpoint Verification for `/api/process-cv`
```powershell
$cvData = @{
  fullName = "Nguyễn Văn Test"
  email = "test@example.com"
  targetRole = "Frontend Developer"
  skills = @("React", "JavaScript", "HTML", "CSS")
  summary = "Lập trình viên đam mê công nghệ"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://127.0.0.1:5000/api/process-cv" -Method Post -Body $cvData -ContentType "application/json"
```
*Expected Output*: JSON response containing `status: "success"`, `candidate`, and `analysis` (with `cv_score`, `improved_summary`, `missing_skills`).

### 5.6 Invalidation Conditions
The findings in this report will be invalidated if:
1. `python_service` is abandoned in favor of a direct external cloud function or purely client-side LLM call.
2. The port configuration changes from `5000` to another port without updating `AI_BASE_URL`.
3. The SDK switches from `google.generativeai` to the newer `google-genai` library, which would require syntax changes in `genai.Client()`.
