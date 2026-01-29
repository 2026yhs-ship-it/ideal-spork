# 배포 필드 테스트 스크립트
# PowerShell에서 실행: .\test-deployment.ps1

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "배포 필드 테스트 시작" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. 의존성 확인
Write-Host "[1/5] 의존성 확인 중..." -ForegroundColor Yellow
if (Test-Path "node_modules") {
    Write-Host "✓ node_modules 폴더 존재" -ForegroundColor Green
} else {
    Write-Host "✗ node_modules 폴더 없음 - npm install 실행 필요" -ForegroundColor Red
    Write-Host "  실행: npm install" -ForegroundColor Yellow
}

# 2. 환경 변수 확인
Write-Host ""
Write-Host "[2/5] 환경 변수 확인 중..." -ForegroundColor Yellow
if (Test-Path ".env") {
    Write-Host "✓ .env 파일 존재" -ForegroundColor Green
    $envContent = Get-Content ".env" -ErrorAction SilentlyContinue
    if ($envContent -match "VITE_SUPABASE_URL") {
        Write-Host "✓ VITE_SUPABASE_URL 설정됨" -ForegroundColor Green
    } else {
        Write-Host "✗ VITE_SUPABASE_URL 없음" -ForegroundColor Red
    }
    if ($envContent -match "VITE_SUPABASE_ANON_KEY") {
        Write-Host "✓ VITE_SUPABASE_ANON_KEY 설정됨" -ForegroundColor Green
    } else {
        Write-Host "✗ VITE_SUPABASE_ANON_KEY 없음" -ForegroundColor Red
    }
} else {
    Write-Host "✗ .env 파일 없음" -ForegroundColor Red
    Write-Host "  .env 파일을 생성하고 환경 변수를 설정하세요" -ForegroundColor Yellow
}

# 3. TypeScript 타입 체크
Write-Host ""
Write-Host "[3/5] TypeScript 타입 체크 중..." -ForegroundColor Yellow
try {
    $tscResult = npm run build 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✓ 타입 체크 통과" -ForegroundColor Green
    } else {
        Write-Host "✗ 타입 체크 실패" -ForegroundColor Red
        Write-Host $tscResult -ForegroundColor Red
    }
} catch {
    Write-Host "✗ 타입 체크 실행 실패: $_" -ForegroundColor Red
}

# 4. 린트 체크
Write-Host ""
Write-Host "[4/5] ESLint 린트 체크 중..." -ForegroundColor Yellow
try {
    $lintResult = npm run lint 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✓ 린트 체크 통과" -ForegroundColor Green
    } else {
        Write-Host "✗ 린트 체크 실패" -ForegroundColor Red
        Write-Host $lintResult -ForegroundColor Red
    }
} catch {
    Write-Host "✗ 린트 체크 실행 실패: $_" -ForegroundColor Red
}

# 5. 빌드 결과 확인
Write-Host ""
Write-Host "[5/5] 빌드 결과 확인 중..." -ForegroundColor Yellow
if (Test-Path "dist") {
    Write-Host "✓ dist 폴더 생성됨" -ForegroundColor Green
    $distFiles = Get-ChildItem "dist" -Recurse | Measure-Object
    Write-Host "  빌드 파일 수: $($distFiles.Count)" -ForegroundColor Cyan
    
    if (Test-Path "dist/index.html") {
        Write-Host "✓ index.html 생성됨" -ForegroundColor Green
    } else {
        Write-Host "✗ index.html 없음" -ForegroundColor Red
    }
} else {
    Write-Host "✗ dist 폴더 없음 - 빌드가 완료되지 않았습니다" -ForegroundColor Red
    Write-Host "  실행: npm run build" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "배포 필드 테스트 완료" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "다음 단계:" -ForegroundColor Yellow
Write-Host "1. npm run preview 로 프리뷰 테스트" -ForegroundColor White
Write-Host "2. DEPLOYMENT_TEST.md 체크리스트 확인" -ForegroundColor White
Write-Host "3. 프로덕션 배포 진행" -ForegroundColor White
