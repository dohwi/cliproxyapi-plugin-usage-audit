// ── DOM cache: populated once at DOMContentLoaded, reused every refresh ──
var DOM = {};
var pendingDohwiTableUpdates = [];

// ── i18n ────────────────────────────────────────────────────────────────────
// Page languages: en, ko, zh-CN. The preference (LANG_PREF_KEY, shared by every dohwi plugin page)
// is 'auto' by default, which follows the CLIProxyAPI console language; a value picked in the
// language menu pins one language. See the @lang-core block below.
var THEME_KEY = 'cpa_plugin_theme';
var I18N = {
  ko: {
    'lang.menu': '언어',
    'lang.auto': 'CLIProxyAPI 설정 따르기',
    'refresh': '새로고침',
    'retry': '다시 시도',
    'period.aria': '기간 선택',
    'preset.today': '오늘', 'preset.yesterday': '어제', 'preset.7d': '7일', 'preset.30d': '30일', 'preset.month': '이번 달', 'preset.custom': '직접',
    'period.custom': '직접 기간', 'period.today': '오늘', 'period.yesterday': '어제', 'period.7d': '최근 7일', 'period.30d': '최근 30일', 'period.month': '이번 달',
    'range.aria': '조회 기간',
    'range.pick': '조회 기간 선택',
    'range.placeholder': '기간 선택',
    'range.title': '직접을 선택하면 날짜를 변경할 수 있습니다.',
    'date.from': '시작일',
    'date.to': '종료일',
    'cal.prev': '이전 달',
    'cal.next': '다음 달',
    'cal.hint': '종료일을 선택하세요',
    'filter.activeLabel': '조회 조건',
    'filter.activeAria': '적용 조건',
    'filter.activeAriaFull': '적용 조건: {d}',
    'filter.default': '오늘 · 전체 Provider · 전체 Model',
    'filter.detail': '세부 필터',
    'filter.providerAria': 'Provider 필터',
    'filter.endpointAria': 'Endpoint 필터',
    'filter.modelAria': 'Model 필터',
    'filter.apiKeyAria': '클라이언트 API 키 필터',
    'filter.status': '상태',
    'filter.statusAria': '상태 필터',
    'filter.reset': '초기화',
    'filter.resetAria': '모든 세부 필터 초기화',
    'all': '전체',
    'status.success': '성공만',
    'status.failed': '실패만',
    'validate.both': '시작일과 종료일을 모두 선택하세요.',
    'validate.order': '시작일은 종료일보다 늦을 수 없습니다.',
    'auth.title': '관리 키가 필요합니다',
    'auth.desc': '사용량 데이터는 관리 인증이 필요합니다. 관리 키는 브라우저에 안전하게 보관되며 주소나 서버에 기록되지 않습니다.',
    'auth.label': '관리 키',
    'auth.submit': '확인',
    'auth.empty': '관리 키를 입력하세요.',
    'auth.invalid': '관리 키가 올바르지 않거나 접근이 거부되었습니다. 다시 입력하세요.',
    'theme.system': '시스템', 'theme.light': '라이트', 'theme.dark': '다크',
    'theme.label': '테마: {mode} (클릭하면 {next})',
    'pagination.first': '첫 페이지',
    'pagination.last': '마지막 페이지 ({page})',
    'pagination.prev': '이전',
    'pagination.next': '다음',
    'pagination.page': '{page}페이지',
    'pagination.aria': '최근 요청 페이지 탐색',
    'err.unavailable': '데이터 사용 불가',
    'err.http': '요청이 실패했습니다 (HTTP {s}).',
    'err.timeout': '요청 시간이 초과되었습니다. 다시 시도하세요.',
    'err.expanded': '더보기 기록을 보고 있습니다. 최신 데이터를 보려면 필터를 변경하거나 다시 시도하세요.',
    'err.load': '데이터를 불러오지 못했습니다: {e}',
    'err.bad_request': '잘못된 요청입니다.',
    'err.not_found': '요청한 경로를 찾을 수 없습니다.',
    'err.store_not_ready': '사용량 저장소가 아직 준비되지 않았습니다. 잠시 후 다시 시도하세요.',
    'err.invalid_time_format': '날짜 또는 시간 형식이 올바르지 않습니다.',
    'err.invalid_time_zone': '시간대가 올바르지 않습니다.',
    'err.invalid_timezone_offset': '시간대 오프셋이 올바르지 않습니다.',
    'err.invalid_range': '시작일이 종료일보다 늦을 수 없습니다.',
    'err.future_from': '시작일로 미래 시각을 지정할 수 없습니다.',
    'err.invalid_status': '상태 필터 값이 올바르지 않습니다.',
    'err.invalid_limit': '한 번에 불러올 개수가 허용 범위를 벗어났습니다.',
    'err.invalid_page': '요청한 페이지 번호가 올바르지 않습니다.',
    'err.summary_range_too_large': '조회 기간이 너무 깁니다. 366일 이내로 줄이세요.',
    'err.summary_bucket_limit': '집계 항목이 너무 많습니다. 기간을 줄이거나 필터 조건을 추가하세요.',
    'err.invalid_cursor': '페이지 정보가 올바르지 않습니다. 처음부터 다시 불러오세요.',
    'err.cursor_expired': '그사이 기록이 바뀌었습니다. 처음부터 다시 불러오세요.',
    'err.read_failed': '사용량 기록을 읽지 못했습니다.',
    'err.truncate_failed': '기록을 삭제하지 못했습니다.',
    'err.marshal_failed': '응답을 만드는 중 오류가 발생했습니다.',
    'flash.suffix': ' · 서버 업데이트로 변경됨',
    'kpi.overview': '개요',
    'kpi.overviewHelp': '공식 집계 기준 요청·전체 수치',
    'kpi.input': '입력',
    'kpi.inputHelp': 'Provider 보고 입력과 캐시 구성',
    'kpi.output': '출력',
    'kpi.outputHelp': '모델 생성 및 추론 토큰',
    'kpi.failPlaceholder': '실패: -건 (-)',
    'kpi.fail': '실패: {n}건 ({r})',
    'kpi.gen': '생성 요청: {n}건',
    'kpi.official': '공식 집계',
    'kpi.inputReported': '입력 (보고값)',
    'kpi.providerBasis': 'Provider 보고 기준',
    'kpi.providerBasisTip': 'Provider 보고값으로 집계 방식에 따라 캐시 포함 여부가 다릅니다.',
    'kpi.noCache': '캐시 제외',
    'kpi.cache': '캐시 입력',
    'kpi.reused': '재사용된 입력',
    'kpi.cacheTip': 'Provider 방식에 따라 캐시 입력은 입력에 포함되거나 별도로 집계됩니다.',
    'kpi.generated': '모델 생성',
    'kpi.reasoning': '추론',
    'kpi.noDouble': '중복 합산 제외',
    'kpi.reasoningTip': '추론은 출력 또는 전체 토큰에 포함될 수 있어 중복 합산하지 않습니다.',
    'kpi.entities': 'Provider {p}개 | Model {m}개',
    'lbl.requests': '총 요청',
    'lbl.failedRequests': '실패 요청',
    'lbl.tokens': '전체 토큰',
    'lbl.inputReported': '입력 보고값',
    'lbl.fresh': '신규 입력',
    'lbl.output': '출력 토큰',
    'lbl.reasoning': '추론 토큰',
    'lbl.cache': '캐시 재사용 토큰',
    'aria.kv': '{l}: {v}',
    'breakdown.title': '상세 집계',
    'breakdown.desc': '필터 기준별 사용량',
    'breakdown.aria': '상세 집계 기준',
    'chart.title': '사용량 추이',
    'chart.daily': '일별 요청량',
    'chart.summary': '{d}일 · 총 {r}건 · 최고 {m}건',
    'chart.empty': '선택 기간 요청 없음',
    'chart.aria': '날짜별 요청 추이 막대 차트',
    'chart.bar': '{date}, 요청 {n}, 상세 보기',
    'tip.requests': '요청: ',
    'tip.total': '전체 토큰 (공식): ',
    'tip.input': '입력 (보고값): ',
    'tip.output': '출력: ',
    'tip.failed': '실패: ',
    'tip.cache': '캐시 (보고값, 비가산): ',
    'tip.reasoning': '추론 (보고값, 비가산): ',
    'th.time': '시간',
    'th.provider': '제공자',
    'th.endpoint': '엔드포인트',
    'th.endpointSource': '엔드포인트/출처',
    'th.model': '모델',
    'lbl.provider': '제공자',
    'lbl.endpoint': '엔드포인트',
    'lbl.model': '모델',
    'lbl.apiKey': 'API 키',
    'th.apiKey': '키 ID',
    'tbl.apiKey': '클라이언트 API 키별 상세 집계',
    'apiKey.unknown': '미확인',
    'dlg.clientKey': '클라이언트 키 ID',
    'th.requests': '요청',
    'th.failed': '실패',
    'th.tokens': '토큰',
    'th.fresh': '신규 입력',
    'th.cache': '캐시',
    'th.output': '출력',
    'th.total': '합계',
    'th.latency': '지연',
    'th.status': '상태',
    'tbl.provider': 'Provider 상세 집계',
    'tbl.endpoint': 'Endpoint 상세 집계',
    'tbl.model': 'Model 상세 집계',
    'tbl.records': '최근 요청 기록 테이블 스크롤 영역',
    'loading.agg': '불러오는 중...',
    'loading.records': '데이터를 불러오는 중입니다...',
    'empty.data': '데이터 없음',
    'empty.records': '표시할 기록이 없습니다.',
    'empty.records.hint': '기간이나 필터를 바꿔 다시 조회해 보세요.',
    'empty.data.hint': '선택한 조건에 맞는 집계가 없습니다.',
    'loading.hint': '잠시만 기다려 주세요.',
    'chart.empty.hint': '기간을 넓히거나 필터를 바꿔 보세요.',
    'records.resetWidths': '열 너비 초기화',
    'records.resize': '{column} 열 너비 조절: 드래그 또는 좌우 방향키',
    'records.title': '최근 요청 기록',
    'records.count': '{n}건',
    'records.desc': '최신 20건 · 필터와 더보기로 전체 로그 추적',
    'records.hint': '기록을 누르면 전체 토큰·Provider·Endpoint·인증 정보를 확인할 수 있습니다.',
    'records.more': '기록 더보기',
    'rec.success': '성공',
    'rec.failed': '실패',
    'rec.status': '요청 상태',
    'dialog.title': '요청 상세 정보',
    'dialog.close': '닫기',
    'dlg.basic': '기본 요청 정보',
    'dlg.routing': '라우팅 및 인증',
    'dlg.account': '계정',
    'dlg.authFile': '인증 파일',
    'dlg.authLabel': '라벨',
    'dlg.authType': '인증 방식',
    'dlg.authIndex': '인증 인덱스',
    'dlg.authRuntimeOnly': '런타임 전용(파일 없음)',
    'dlg.authUnmatched': '현재 활성 인증 파일에 없음',
    'dlg.authFetchFailed': '인증 파일 목록을 불러오지 못함',
    'dlg.authLoading': '인증 정보를 불러오는 중...',
    'dlg.authDisabled': '현재 비활성화됨',
    'dlg.authUnavailable': '기록된 인증 라우팅 정보가 없습니다.',
    'dlg.authTypeOAuth': 'OAuth',
    'dlg.authTypeApiKey': 'API 키',
    'dlg.time': '요청 시각',
    'dlg.status': '상태',
    'dlg.failureStatus': '실패 상태',
    'dlg.tokens': '토큰 및 응답 속도',
    'dlg.total': '총 토큰',
    'dlg.input': '입력(캐시 포함)',
    'dlg.fresh': '신규 입력',
    'dlg.output': '출력',
    'dlg.reasoning': '추론',
    'dlg.cached': '캐시 입력',
    'dlg.alias': '별칭',
    'dlg.thinking': '추론 모드',
    'dlg.serviceTier': '서비스 티어',
    'dlg.thinkingOn': '켜짐',
    'dlg.thinkingOff': '꺼짐',
    'dlg.tierRequested': '요청: {tier}',
    'badge.thinkingTip': '추론 토큰 {n}개',
    'tier.fast': '패스트',
    'tier.priority': '우선',
    'tier.standard': '표준',
    'dlg.endpointSource': '엔드포인트·출처',
    'dlg.latency': '총 지연',
    'dlg.ttft': '첫 토큰 시간'
  },
  en: {
    'lang.menu': 'Language',
    'lang.auto': 'Follow CLIProxyAPI',
    'refresh': 'Refresh',
    'retry': 'Retry',
    'period.aria': 'Select period',
    'preset.today': 'Today', 'preset.yesterday': 'Yesterday', 'preset.7d': '7 days', 'preset.30d': '30 days', 'preset.month': 'This month', 'preset.custom': 'Custom',
    'period.custom': 'Custom range', 'period.today': 'Today', 'period.yesterday': 'Yesterday', 'period.7d': 'Last 7 days', 'period.30d': 'Last 30 days', 'period.month': 'This month',
    'range.aria': 'Date range',
    'range.pick': 'Select date range',
    'range.placeholder': 'Select period',
    'range.title': 'Choose Custom to change the dates.',
    'date.from': 'Start date',
    'date.to': 'End date',
    'cal.prev': 'Previous month',
    'cal.next': 'Next month',
    'cal.hint': 'Select an end date',
    'filter.activeLabel': 'Filters',
    'filter.activeAria': 'Active filters',
    'filter.activeAriaFull': 'Active filters: {d}',
    'filter.default': 'Today \u00b7 All providers \u00b7 All models',
    'filter.detail': 'Detailed filters',
    'filter.providerAria': 'Provider filter',
    'filter.endpointAria': 'Endpoint filter',
    'filter.modelAria': 'Model filter',
    'filter.apiKeyAria': 'Client API key filter',
    'filter.status': 'Status',
    'filter.statusAria': 'Status filter',
    'filter.reset': 'Reset',
    'filter.resetAria': 'Reset all detailed filters',
    'all': 'All',
    'status.success': 'Successful only',
    'status.failed': 'Failed only',
    'validate.both': 'Select both a start and an end date.',
    'validate.order': 'The start date cannot be after the end date.',
    'auth.title': 'Management key required',
    'auth.desc': 'Usage data requires management authentication. The key is kept only in this tab\'s session and is never written to the address or the server. A key already saved by the Management Center is reused read-only.',
    'auth.label': 'Management key',
    'auth.submit': 'Continue',
    'auth.empty': 'Enter the management key.',
    'auth.invalid': 'The management key is invalid or access was denied. Enter it again.',
    'theme.system': 'System', 'theme.light': 'Light', 'theme.dark': 'Dark',
    'theme.label': 'Theme: {mode} (click for {next})',
    'pagination.first': 'First page',
    'pagination.last': 'Last page ({page})',
    'pagination.prev': 'Previous',
    'pagination.next': 'Next',
    'pagination.page': 'Page {page}',
    'pagination.aria': 'Recent requests pagination',
    'err.unavailable': 'Data unavailable',
    'err.http': 'Request failed (HTTP {s}).',
    'err.timeout': 'The request timed out. Please try again.',
    'err.expanded': 'You are viewing loaded records. Change a filter or retry to see the latest data.',
    'err.load': 'Failed to load data: {e}',
    'err.bad_request': 'The request is invalid.',
    'err.not_found': 'The requested route was not found.',
    'err.store_not_ready': 'Usage storage is not ready yet. Try again shortly.',
    'err.invalid_time_format': 'The date or time format is invalid.',
    'err.invalid_time_zone': 'The time zone is invalid.',
    'err.invalid_timezone_offset': 'The time zone offset is invalid.',
    'err.invalid_range': 'The start date must not be after the end date.',
    'err.future_from': 'The start date cannot be in the future.',
    'err.invalid_status': 'The status filter is invalid.',
    'err.invalid_limit': 'The page size is out of range.',
    'err.invalid_page': 'The requested page number is out of range.',
    'err.summary_range_too_large': 'The range is too long. Keep it within 366 days.',
    'err.summary_bucket_limit': 'Too many groups to summarize. Narrow the range or filters.',
    'err.invalid_cursor': 'The page position is invalid. Reload from the start.',
    'err.cursor_expired': 'Records changed in the meantime. Reload from the start.',
    'err.read_failed': 'Could not read the usage records.',
    'err.truncate_failed': 'Could not delete the records.',
    'err.marshal_failed': 'Could not build the response.',
    'flash.suffix': ' \u00b7 Changed by server update',
    'kpi.overview': 'Overview',
    'kpi.overviewHelp': 'Requests and totals from official aggregation',
    'kpi.input': 'Input',
    'kpi.inputHelp': 'Provider-reported input and cache breakdown',
    'kpi.output': 'Output',
    'kpi.outputHelp': 'Model-generated and reasoning tokens',
    'kpi.failPlaceholder': 'Failed: - (-)',
    'kpi.fail': 'Failed: {n} ({r})',
    'kpi.gen': 'Generation requests: {n}',
    'kpi.official': 'Official count',
    'kpi.inputReported': 'Input (reported)',
    'kpi.providerBasis': 'Provider-reported',
    'kpi.providerBasisTip': 'Reported by the provider; whether cache is included depends on the provider.',
    'kpi.noCache': 'Excludes cache',
    'kpi.cache': 'Cached input',
    'kpi.reused': 'Reused input',
    'kpi.cacheTip': 'Depending on the provider, cached input is either included in input or counted separately.',
    'kpi.generated': 'Model generated',
    'kpi.reasoning': 'Reasoning',
    'kpi.noDouble': 'Not double-counted',
    'kpi.reasoningTip': 'Reasoning may already be included in output or total tokens, so it is not added again.',
    'kpi.entities': 'Providers {p} | Models {m}',
    'lbl.requests': 'Total requests',
    'lbl.failedRequests': 'Failed requests',
    'lbl.tokens': 'Total tokens',
    'lbl.inputReported': 'Reported input',
    'lbl.fresh': 'Fresh input',
    'lbl.output': 'Output tokens',
    'lbl.reasoning': 'Reasoning tokens',
    'lbl.cache': 'Cached tokens reused',
    'aria.kv': '{l}: {v}',
    'breakdown.title': 'Breakdown',
    'breakdown.desc': 'Usage by filter dimension',
    'breakdown.aria': 'Breakdown dimension',
    'chart.title': 'Usage trend',
    'chart.daily': 'Daily requests',
    'chart.summary': '{d} days \u00b7 {r} requests total \u00b7 peak {m}',
    'chart.empty': 'No requests in the selected period',
    'chart.aria': 'Bar chart of daily requests',
    'chart.bar': '{date}, {n} requests, view details',
    'tip.requests': 'Requests: ',
    'tip.total': 'Total tokens (official): ',
    'tip.input': 'Input (reported): ',
    'tip.output': 'Output: ',
    'tip.failed': 'Failed: ',
    'tip.cache': 'Cached (reported, non-additive): ',
    'tip.reasoning': 'Reasoning (reported, non-additive): ',
    'th.time': 'Time',
    'th.provider': 'Provider',
    'th.endpoint': 'Endpoint',
    'th.endpointSource': 'Endpoint/Source',
    'th.model': 'Model',
    'lbl.provider': 'Provider',
    'lbl.endpoint': 'Endpoint',
    'lbl.model': 'Model',
    'lbl.apiKey': 'API key',
    'th.apiKey': 'Key ID',
    'tbl.apiKey': 'Client API key breakdown',
    'apiKey.unknown': 'Unknown',
    'dlg.clientKey': 'Client key ID',
    'th.requests': 'Requests',
    'th.failed': 'Failed',
    'th.tokens': 'Tokens',
    'th.fresh': 'New input',
    'th.cache': 'Cache',
    'th.output': 'Output',
    'th.total': 'Total',
    'th.latency': 'Latency',
    'th.status': 'Status',
    'tbl.provider': 'Provider breakdown',
    'tbl.endpoint': 'Endpoint breakdown',
    'tbl.model': 'Model breakdown',
    'tbl.records': 'Recent requests table scroll area',
    'loading.agg': 'Loading...',
    'loading.records': 'Loading data...',
    'empty.data': 'No data',
    'empty.records': 'No records to display.',
    'empty.records.hint': 'Try changing the period or filters.',
    'empty.data.hint': 'No aggregates match the selected conditions.',
    'loading.hint': 'Please wait a moment.',
    'chart.empty.hint': 'Try a wider period or different filters.',
    'records.resetWidths': 'Reset column widths',
    'records.resize': 'Resize {column}: drag or use the left and right arrow keys',
    'records.title': 'Recent requests',
    'records.count': '{n} records',
    'records.count.one': '1 record',
    'records.desc': 'Latest 20 \u00b7 Trace the full log with filters and Load more',
    'records.hint': 'Tap a record to see full tokens, provider, endpoint and auth file.',
    'records.more': 'Load more',
    'rec.success': 'Success',
    'rec.failed': 'Failed',
    'rec.status': 'Request status',
    'dialog.title': 'Request details',
    'dialog.close': 'Close',
    'dlg.basic': 'Request info',
    'dlg.routing': 'Routing & auth',
    'dlg.account': 'Account',
    'dlg.authFile': 'Auth file',
    'dlg.authLabel': 'Label',
    'dlg.authType': 'Auth type',
    'dlg.authIndex': 'Auth index',
    'dlg.authRuntimeOnly': 'Runtime only (no file)',
    'dlg.authUnmatched': 'Not in active auth files',
    'dlg.authFetchFailed': 'Could not load auth files',
    'dlg.authLoading': 'Loading auth info…',
    'dlg.authDisabled': 'Currently disabled',
    'dlg.authUnavailable': 'No routing auth recorded.',
    'dlg.authTypeOAuth': 'OAuth',
    'dlg.authTypeApiKey': 'API key',
    'dlg.time': 'Requested at',
    'dlg.status': 'Status',
    'dlg.failureStatus': 'Failure status',
    'dlg.tokens': 'Tokens & latency',
    'dlg.total': 'Total tokens (authoritative)',
    'dlg.input': 'Input (incl. cache)',
    'dlg.fresh': 'Fresh input',
    'dlg.output': 'Output tokens',
    'dlg.reasoning': 'Reasoning tokens',
    'dlg.cached': 'Cached input',
    'dlg.alias': 'Alias',
    'dlg.thinking': 'Thinking',
    'dlg.serviceTier': 'Service tier',
    'dlg.thinkingOn': 'Enabled',
    'dlg.thinkingOff': 'Off',
    'dlg.tierRequested': 'Requested: {tier}',
    'badge.thinkingTip': '{n} reasoning tokens',
    'tier.fast': 'Fast',
    'tier.priority': 'Priority',
    'tier.standard': 'Standard',
    'dlg.endpointSource': 'Endpoint / Source',
    'dlg.latency': 'Total latency',
    'dlg.ttft': 'TTFT (time to first token)'
  },
  'zh-CN': {
    'lang.menu': '语言',
    'lang.auto': '跟随 CLIProxyAPI',
    'refresh': '刷新',
    'retry': '重试',
    'period.aria': '选择时间范围',
    'preset.today': '今天', 'preset.yesterday': '昨天', 'preset.7d': '7 天', 'preset.30d': '30 天', 'preset.month': '本月', 'preset.custom': '自定义',
    'period.custom': '自定义范围', 'period.today': '今天', 'period.yesterday': '昨天', 'period.7d': '最近 7 天', 'period.30d': '最近 30 天', 'period.month': '本月',
    'range.aria': '查询时间范围',
    'range.pick': '选择日期范围',
    'range.placeholder': '选择时间范围',
    'range.title': '选择“自定义”后即可修改日期。',
    'date.from': '开始日期',
    'date.to': '结束日期',
    'cal.prev': '上个月',
    'cal.next': '下个月',
    'cal.hint': '请选择结束日期',
    'filter.activeLabel': '筛选条件',
    'filter.activeAria': '当前筛选条件',
    'filter.activeAriaFull': '当前筛选条件：{d}',
    'filter.default': '今天 \u00b7 全部提供商 \u00b7 全部模型',
    'filter.detail': '详细筛选',
    'filter.providerAria': '提供商筛选',
    'filter.endpointAria': '端点筛选',
    'filter.modelAria': '模型筛选',
    'filter.apiKeyAria': '客户端 API 密钥筛选',
    'filter.status': '状态',
    'filter.statusAria': '状态筛选',
    'filter.reset': '重置',
    'filter.resetAria': '重置所有详细筛选',
    'all': '全部',
    'status.success': '仅成功',
    'status.failed': '仅失败',
    'validate.both': '请同时选择开始日期和结束日期。',
    'validate.order': '开始日期不能晚于结束日期。',
    'auth.title': '需要管理密钥',
    'auth.desc': '查看用量数据需要管理认证。管理密钥只保存在此标签页的会话中，不会写入网址，也不会保存到服务器。如果管理中心已保存密钥，将以只读方式复用。',
    'auth.label': '管理密钥',
    'auth.submit': '确认',
    'auth.empty': '请输入管理密钥。',
    'auth.invalid': '管理密钥无效或访问被拒绝，请重新输入。',
    'theme.system': '跟随系统', 'theme.light': '浅色', 'theme.dark': '深色',
    'theme.label': '主题：{mode}（点击切换为{next}）',
    'pagination.first': '第一页',
    'pagination.last': '最后一页 ({page})',
    'pagination.prev': '上一页',
    'pagination.next': '下一页',
    'pagination.page': '第 {page} 页',
    'pagination.aria': '最近请求分页',
    'err.unavailable': '数据不可用',
    'err.http': '请求失败（HTTP {s}）。',
    'err.timeout': '请求超时，请重试。',
    'err.expanded': '当前显示的是已加载的记录。如需查看最新数据，请更改筛选条件或重试。',
    'err.load': '加载数据失败：{e}',
    'err.bad_request': '请求无效。',
    'err.not_found': '找不到请求的路径。',
    'err.store_not_ready': '用量存储尚未就绪，请稍后重试。',
    'err.invalid_time_format': '日期或时间格式无效。',
    'err.invalid_time_zone': '时区无效。',
    'err.invalid_timezone_offset': '时区偏移无效。',
    'err.invalid_range': '开始日期不能晚于结束日期。',
    'err.future_from': '开始日期不能是未来的时间。',
    'err.invalid_status': '状态筛选值无效。',
    'err.invalid_limit': '每页条数超出允许范围。',
    'err.invalid_page': '请求的页码超出允许范围。',
    'err.summary_range_too_large': '时间范围过长，请缩短到 366 天以内。',
    'err.summary_bucket_limit': '汇总分组过多，请缩短时间范围或增加筛选条件。',
    'err.invalid_cursor': '分页位置无效，请从头重新加载。',
    'err.cursor_expired': '记录在此期间已发生变化，请从头重新加载。',
    'err.read_failed': '无法读取用量记录。',
    'err.truncate_failed': '无法删除记录。',
    'err.marshal_failed': '生成响应时出错。',
    'flash.suffix': ' \u00b7 已因服务器更新而变更',
    'kpi.overview': '概览',
    'kpi.overviewHelp': '按官方统计的请求数与总量',
    'kpi.input': '输入',
    'kpi.inputHelp': '提供商上报的输入及缓存构成',
    'kpi.output': '输出',
    'kpi.outputHelp': '模型生成及推理 Token',
    'kpi.failPlaceholder': '失败：-（-）',
    'kpi.fail': '失败：{n} 次（{r}）',
    'kpi.gen': '生成请求：{n} 次',
    'kpi.official': '官方统计',
    'kpi.inputReported': '输入（上报值）',
    'kpi.providerBasis': '按提供商上报',
    'kpi.providerBasisTip': '数值由提供商上报，是否包含缓存取决于提供商的统计方式。',
    'kpi.noCache': '不含缓存',
    'kpi.cache': '缓存输入',
    'kpi.reused': '复用的输入',
    'kpi.cacheTip': '根据提供商的不同，缓存输入可能计入输入，也可能单独统计。',
    'kpi.generated': '模型生成',
    'kpi.reasoning': '推理',
    'kpi.noDouble': '不重复计算',
    'kpi.reasoningTip': '推理可能已包含在输出或总 Token 中，因此不再重复相加。',
    'kpi.entities': '提供商 {p} 个 | 模型 {m} 个',
    'lbl.requests': '请求总数',
    'lbl.failedRequests': '失败请求',
    'lbl.tokens': '总 Token',
    'lbl.inputReported': '输入上报值',
    'lbl.fresh': '新输入',
    'lbl.output': '输出 Token',
    'lbl.reasoning': '推理 Token',
    'lbl.cache': '缓存复用 Token',
    'aria.kv': '{l}：{v}',
    'breakdown.title': '明细统计',
    'breakdown.desc': '按筛选维度查看用量',
    'breakdown.aria': '明细统计维度',
    'chart.title': '用量趋势',
    'chart.daily': '每日请求量',
    'chart.summary': '{d} 天 \u00b7 共 {r} 次请求 \u00b7 峰值 {m} 次',
    'chart.empty': '所选时间范围内没有请求',
    'chart.aria': '每日请求趋势柱状图',
    'chart.bar': '{date}，请求 {n} 次，查看详情',
    'tip.requests': '请求：',
    'tip.total': '总 Token（官方）：',
    'tip.input': '输入（上报值）：',
    'tip.output': '输出：',
    'tip.failed': '失败：',
    'tip.cache': '缓存（上报值，不计入合计）：',
    'tip.reasoning': '推理（上报值，不计入合计）：',
    'th.time': '时间',
    'th.provider': '提供商',
    'th.endpoint': '端点',
    'th.endpointSource': '端点/来源',
    'th.model': '模型',
    'lbl.provider': '提供商',
    'lbl.endpoint': '端点',
    'lbl.model': '模型',
    'lbl.apiKey': 'API 密钥',
    'th.apiKey': '密钥 ID',
    'tbl.apiKey': '客户端 API 密钥明细统计',
    'apiKey.unknown': '未知',
    'dlg.clientKey': '客户端密钥 ID',
    'th.requests': '请求',
    'th.failed': '失败',
    'th.tokens': 'Token',
    'th.fresh': '新输入',
    'th.cache': '缓存',
    'th.output': '输出',
    'th.total': '合计',
    'th.latency': '延迟',
    'th.status': '状态',
    'tbl.provider': '提供商明细统计',
    'tbl.endpoint': '端点明细统计',
    'tbl.model': '模型明细统计',
    'tbl.records': '最近请求记录表格滚动区域',
    'loading.agg': '加载中…',
    'loading.records': '正在加载数据…',
    'empty.data': '暂无数据',
    'empty.records': '没有可显示的记录。',
    'empty.records.hint': '请尝试更改时间范围或筛选条件。',
    'empty.data.hint': '没有符合所选条件的统计数据。',
    'loading.hint': '请稍候。',
    'chart.empty.hint': '请尝试扩大时间范围或更改筛选条件。',
    'records.resetWidths': '重置列宽',
    'records.resize': '调整{column}列宽：拖动或使用左右方向键',
    'records.title': '最近请求记录',
    'records.count': '{n} 条',
    'records.count.one': '{n} 条',
    'records.desc': '最新 20 条 \u00b7 可通过筛选和“加载更多”查看完整日志',
    'records.hint': '点击记录可查看完整的 Token、提供商、端点和认证文件信息。',
    'records.more': '加载更多',
    'rec.success': '成功',
    'rec.failed': '失败',
    'rec.status': '请求状态',
    'dialog.title': '请求详情',
    'dialog.close': '关闭',
    'dlg.basic': '请求信息',
    'dlg.routing': '路由与认证',
    'dlg.account': '账号',
    'dlg.authFile': '认证文件',
    'dlg.authLabel': '标签',
    'dlg.authType': '认证方式',
    'dlg.authIndex': '认证索引',
    'dlg.authRuntimeOnly': '仅运行时（无文件）',
    'dlg.authUnmatched': '不在当前认证文件列表中',
    'dlg.authFetchFailed': '无法加载认证文件列表',
    'dlg.authLoading': '正在加载认证信息…',
    'dlg.authDisabled': '当前已禁用',
    'dlg.authUnavailable': '未记录认证路由信息。',
    'dlg.authTypeOAuth': 'OAuth',
    'dlg.authTypeApiKey': 'API 密钥',
    'dlg.time': '请求时间',
    'dlg.status': '状态',
    'dlg.failureStatus': '失败状态',
    'dlg.tokens': 'Token 与延迟',
    'dlg.total': '总 Token（官方统计）',
    'dlg.input': '输入（含缓存）',
    'dlg.fresh': '新输入',
    'dlg.output': '输出',
    'dlg.reasoning': '推理',
    'dlg.cached': '缓存输入',
    'dlg.alias': '别名',
    'dlg.thinking': '思考模式',
    'dlg.serviceTier': '服务层级',
    'dlg.thinkingOn': '已启用',
    'dlg.thinkingOff': '已关闭',
    'dlg.tierRequested': '请求层级：{tier}',
    'badge.thinkingTip': '{n} 个推理 Token',
    'tier.fast': '快速',
    'tier.priority': '优先',
    'tier.standard': '标准',
    'dlg.endpointSource': '端点/来源',
    'dlg.latency': '总延迟',
    'dlg.ttft': '首 Token 延迟（TTFT）'
  }
};
var lastSummaryData = null;

// ===== dohwi CLIProxyAPI plugins: shared language core + menu (keep in sync across plugins) =====
// @lang-core-begin
// Language preference shared by every dohwi plugin page (same origin):
//   'auto' (default) follows the CLIProxyAPI console language; 'en' | 'ko' | 'zh-CN' pin one.
// The console's own entry (cli-proxy-language) is read, never written or removed.
// Older plugin versions used cpa_plugin_lang / cpa_plugin_lang_host; they are ignored on
// purpose so every page starts on 'auto' again.
var LANG_PREF_KEY = 'cpa_plugin_language';
var HOST_LANG_KEY = 'cli-proxy-language';
var LANGS = ['en', 'ko', 'zh-CN'];
// Native names; never translated.
var LANG_NAMES = { en: 'English', ko: '한국어', 'zh-CN': '简体中文' };
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

var RECORD_WIDTH_KEY = 'cpa_usage_audit_record_widths_v1';
var RECORD_MIN_WIDTH = 64, RECORD_MAX_WIDTH = 960;
function readRecordWidths(count) {
  try {
    var saved = JSON.parse(lsGet(RECORD_WIDTH_KEY));
    if (Array.isArray(saved) && saved.length === count && saved.every(function(w) {
      return Number.isFinite(w) && w >= RECORD_MIN_WIDTH && w <= RECORD_MAX_WIDTH;
    })) return saved;
  } catch (e) { /* Use responsive defaults if the preference is damaged. */ }
  return null;
}
function saveRecordWidths(widths) {
  if (widths) lsSet(RECORD_WIDTH_KEY, JSON.stringify(widths));
  else try { localStorage.removeItem(RECORD_WIDTH_KEY); } catch (e) {}
}

function hostDoc() { try { if (window.parent && window.parent !== window) return window.parent.document; } catch (e) {} return null; }
// hostLangRaw: the console language as the console stores it, '' when unknown.
// Same-origin parent <html lang> first, then its persisted store: zustand JSON
// {"state":{"language":"ko"}}, {"language":"ko"} or (older builds) the bare string.
function hostLangRaw() {
  try { var d = hostDoc(), v = d && d.documentElement.getAttribute('lang'); if (v && String(v).trim()) return String(v).trim(); } catch (e) {}
  var raw = lsGet(HOST_LANG_KEY);
  if (!raw) return '';
  var j;
  try { j = JSON.parse(raw); } catch (e) { return String(raw).trim(); }
  if (typeof j === 'string') return j.trim();
  var l = j && ((j.state && j.state.language) || j.language);
  return typeof l === 'string' ? l.trim() : '';
}
// normLang maps any BCP 47 tag to a page language: ko* → ko, zh* (zh-CN, zh-TW, zh-Hant…)
// → zh-CN, everything else (en, ru, tr, vi…) → en. '' stays ''.
function normLang(raw) {
  var s = String(raw || '').trim().toLowerCase();
  if (!s) return '';
  if (/^ko(\b|-|_)/.test(s) || s === 'ko') return 'ko';
  if (/^zh(\b|-|_)/.test(s) || s === 'zh') return 'zh-CN';
  return 'en';
}
function readLangPref() { var v = lsGet(LANG_PREF_KEY); return v === 'auto' || LANGS.indexOf(v) >= 0 ? v : 'auto'; }
function browserLang() {
  var n = '';
  try { n = (navigator.languages && navigator.languages[0]) || navigator.language || ''; } catch (e) {}
  return normLang(n) || 'en';
}
// resolveLang: the language a preference shows right now.
function resolveLang(pref) { return pref && pref !== 'auto' ? pref : (normLang(hostLangRaw()) || browserLang()); }
function writeLangPref(pref) { lsSet(LANG_PREF_KEY, pref === 'auto' || LANGS.indexOf(pref) >= 0 ? pref : 'auto'); }
// Intl locale for dates and numbers.
function intlLocale(lang) { return lang === 'ko' ? 'ko-KR' : lang === 'zh-CN' ? 'zh-CN' : 'en-US'; }
// @lang-core-end

// ---- live follow: call once after the page applied its first language ----
// onChange(newLang) is called only when the resolved language actually changes.
function watchLanguage(getLang, onChange) {
  function check() { var next = resolveLang(readLangPref()); if (next !== getLang()) onChange(next); }
  try { window.addEventListener('storage', function (e) { if (!e || e.key === null || e.key === LANG_PREF_KEY || e.key === HOST_LANG_KEY) check(); }); } catch (e) {}
  try { var d = hostDoc(); if (d && window.MutationObserver) new MutationObserver(check).observe(d.documentElement, { attributes: true, attributeFilter: ['lang'] }); } catch (e) {}
  return check;
}

// ---- language menu (popover) ----
// buttons: the page's language icon buttons (header and auth gate).
// opts.t(key): translation; uses 'lang.menu' and 'lang.auto'.
// opts.onSelect(pref): called after the preference was written.
var LANG_CHECK_SVG = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function initLangMenu(buttons, opts) {
  var menu = null, owner = null;
  function label(b) {
    var shown = resolveLang(readLangPref()), name = LANG_NAMES[shown] || '';
    // Full-width colon in Chinese, ASCII colon + space elsewhere.
    var text = opts.t('lang.menu') + (shown === 'zh-CN' ? '：' : ': ') + name;
    b.setAttribute('aria-label', text); b.title = text;
    b.setAttribute('aria-haspopup', 'menu');
    b.setAttribute('aria-expanded', menu && owner === b ? 'true' : 'false');
  }
  function paintButtons() { for (var i = 0; i < buttons.length; i++) if (buttons[i]) label(buttons[i]); }
  function items() { return menu ? Array.prototype.slice.call(menu.querySelectorAll('.lang-menu-item')) : []; }
  function close(focusOwner) {
    if (!menu) return;
    var b = owner;
    menu.parentNode && menu.parentNode.removeChild(menu);
    menu = null; owner = null;
    document.removeEventListener('pointerdown', onOutside, true);
    window.removeEventListener('resize', onWinChange);
    window.removeEventListener('scroll', onWinChange, true);
    paintButtons();
    if (focusOwner && b) b.focus();
  }
  function onOutside(e) { if (menu && !menu.contains(e.target) && e.target !== owner && !(owner && owner.contains(e.target))) close(false); }
  function onWinChange(e) { if (!menu || e.target !== menu) close(false); }
  function addItem(pref, text, sub) {
    var it = document.createElement('button');
    it.type = 'button'; it.className = 'lang-menu-item';
    it.setAttribute('role', 'menuitemradio');
    it.setAttribute('aria-checked', readLangPref() === pref ? 'true' : 'false');
    it.setAttribute('data-pref', pref);
    if (pref !== 'auto') it.setAttribute('lang', pref);
    it.tabIndex = -1;
    var check = document.createElement('span'); check.className = 'lang-menu-check'; check.innerHTML = LANG_CHECK_SVG; // static constant only
    var main = document.createElement('span'); main.className = 'lang-menu-label'; main.textContent = text;
    it.appendChild(check); it.appendChild(main);
    if (sub) { var s = document.createElement('span'); s.className = 'lang-menu-sub'; s.textContent = sub; it.appendChild(s); }
    it.addEventListener('click', function () { select(pref); });
    menu.appendChild(it);
  }
  function select(pref) {
    writeLangPref(pref);
    close(true);
    opts.onSelect(pref);
    paintButtons();
  }
  function place(b) {
    var r = b.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    var m = 8, gap = 4;
    var clear = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dashboard-top-offset'));
    var start = Math.max(clear, r.bottom + gap);
    var below = vh - start - m, above = r.top - gap - clear;
    var up = below < menu.offsetHeight && above > below;
    menu.style.maxHeight = Math.max(0, up ? above : below) + 'px';
    var w = menu.offsetWidth;
    var left = Math.min(Math.max(m, r.right - w), Math.max(m, vw - w - m));
    var top = up ? r.top - gap - menu.offsetHeight : start;
    menu.style.left = Math.round(left) + 'px';
    menu.style.top = Math.round(top) + 'px';
  }
  function open(b, focusWhich) {
    close(false);
    owner = b;
    menu = document.createElement('div');
    menu.className = 'lang-menu'; menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', opts.t('lang.menu'));
    addItem('auto', opts.t('lang.auto'), LANG_NAMES[normLang(hostLangRaw()) || browserLang()]);
    var sep = document.createElement('div'); sep.className = 'lang-menu-sep'; sep.setAttribute('role', 'separator'); menu.appendChild(sep);
    for (var i = 0; i < LANGS.length; i++) addItem(LANGS[i], LANG_NAMES[LANGS[i]], '');
    menu.addEventListener('keydown', onKey);
    document.body.appendChild(menu);
    place(b);
    paintButtons();
    var list = items(), idx = 0;
    for (var j = 0; j < list.length; j++) if (list[j].getAttribute('aria-checked') === 'true') idx = j;
    if (focusWhich === 'last') idx = list.length - 1;
    if (list[idx]) list[idx].focus();
    document.addEventListener('pointerdown', onOutside, true);
    window.addEventListener('resize', onWinChange);
    window.addEventListener('scroll', onWinChange, true);
  }
  function onKey(e) {
    var list = items(), i = list.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); close(true); }
    else if (e.key === 'Tab') { close(true); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
    else if (e.key === 'Home') { e.preventDefault(); list[0].focus(); }
    else if (e.key === 'End') { e.preventDefault(); list[list.length - 1].focus(); }
  }
  for (var i = 0; i < buttons.length; i++) (function (b) {
    if (!b) return;
    b.addEventListener('click', function () { if (menu && owner === b) close(true); else open(b); });
    b.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); open(b); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); open(b, 'last'); }
    });
  })(buttons[i]);
  paintButtons();
  // Call after a language change so labels follow.
  return { refresh: paintButtons, close: function () { close(false); } };
}

// ---- page glue ----
var langPref = readLangPref();
var currentLang = resolveLang(langPref);
function uiLocale() { return intlLocale(currentLang); }

function t(key, params) {
  var table = I18N[currentLang] || I18N.en;
  var s = table[key];
  if (s == null) s = I18N.en[key];
  if (s == null) return key;
  if (params) s = s.replace(/\{(\w+)\}/g, function(m, k) { return params[k] != null ? String(params[k]) : m; });
  return s;
}
// Count-aware lookup: a language may carry a '.one' variant where its grammar needs it (English).
function tn(key, n, params) {
  var p = params || {};
  p.n = n;
  var table = I18N[currentLang] || I18N.en;
  if (Number(n) === 1 && Object.prototype.hasOwnProperty.call(table, key + '.one')) key += '.one';
  return t(key, p);
}
function kvLabel(labelKey, value) { return t('aria.kv', { l: t(labelKey), v: value }); }

function eachNode(selector, fn) {
  if (typeof document === 'undefined' || !document.querySelectorAll) return;
  var list = document.querySelectorAll(selector);
  if (list && list.forEach) list.forEach(fn);
}
var langMenu = null;
function applyStaticI18n() {
  if (typeof document === 'undefined') return;
  var root = document.documentElement;
  if (root && root.setAttribute) root.setAttribute('lang', currentLang);
  eachNode('[data-i18n]', function(el) { el.textContent = t(el.getAttribute('data-i18n')); });
  eachNode('[data-i18n-aria]', function(el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
  eachNode('[data-i18n-title]', function(el) { el.setAttribute('title', t(el.getAttribute('data-i18n-title'))); });
  // KPI values keep their numeric aria text; only the label part follows the language.
  eachNode('[data-i18n-label]', function(el) {
    var shown = String(el.textContent || '');
    el.setAttribute('aria-label', kvLabel(el.getAttribute('data-i18n-label'), /\d/.test(shown) ? shown : '0'));
  });
  eachNode('[data-i18n-count]', function(el) { el.textContent = tn(el.getAttribute('data-i18n-count'), (state.records && state.records.length) || 0); });
  if (typeof applyTheme === 'function') applyTheme();
  eachNode('.lang-toggle', function(btn) { btn.setAttribute('data-current-lang', currentLang); });
  if (langMenu) langMenu.refresh();
}
// setLanguage shows lang (a resolved page language) and re-renders; it never writes the preference.
function setLanguage(lang) {
  var next = LANGS.indexOf(lang) >= 0 ? lang : '';
  if (!next || next === currentLang) return;
  currentLang = next;
  applyStaticI18n();
  if (typeof window !== 'undefined' && window.renderDashboardLanguage) window.renderDashboardLanguage();
  // Re-derive everything that was built from translated text.
  extractFilterOptions(null, null);
  [DOM.filterProvider, DOM.filterEndpoint, DOM.filterModel, DOM.filterApiKey, DOM.filterStatus].forEach(function(field) { if (field) updateSelectTitle(field); });
  updateActiveFilterBadge();
  if (lastSummaryData) renderSummary(lastSummaryData);
  if (state.hasLoadedData) paintRecords();
  var overlay = DOM.detailOverlay || document.getElementById('detailOverlay');
  if (overlay && overlay.classList && overlay.classList.contains('open') && (state.openRecord || state.openRecordIdx != null)) {
    if (typeof refreshOpenRecordDetail === 'function') refreshOpenRecordDetail();
    else showRecordDetail(state.openRecordIdx, state.drawerOpener);
  }
}
// selectLanguagePref stores a menu choice ('auto' | 'en' | 'ko' | 'zh-CN') and shows it.
function selectLanguagePref(pref) {
  writeLangPref(pref);
  langPref = readLangPref();
  setLanguage(resolveLang(langPref));
}
function initLanguageControls() {
  applyStaticI18n();
  var buttons = [];
  eachNode('.lang-toggle', function(btn) { buttons.push(btn); });
  if (buttons.length) langMenu = initLangMenu(buttons, { t: t, onSelect: function(pref) { langPref = pref; setLanguage(resolveLang(pref)); } });
  watchLanguage(function() { return currentLang; }, function(next) { langPref = readLangPref(); setLanguage(next); });
}

// Theme: system (default) | light | dark, chosen with the toggle next to the language button.
// "system" follows the host Management Center (light | dark; its white variant counts as light; auto resolves via the OS).
// Only this choice is stored (THEME_KEY); the host's own theme entry is read, never written.
// Inside the console iframe the parent's data-theme wins; otherwise cli-proxy-theme, then the OS.
var HOST_THEME_KEY = 'cli-proxy-theme';
var THEME_MODES = ['system', 'light', 'dark'];
function readThemeMode() {
  try { var v = localStorage.getItem(THEME_KEY); return THEME_MODES.indexOf(v) >= 0 ? v : 'system'; } catch (e) { return 'system'; }
}
var themeMode = readThemeMode();
function osTheme() {
  try { if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark'; } catch (e) {}
  return 'light';
}
function hostTheme() {
  try {
    if (window.parent && window.parent !== window) {
      var pt = window.parent.document.documentElement.getAttribute('data-theme');
      return pt === 'dark' ? 'dark' : 'light';
    }
  } catch (e) {} // cross-origin parent: fall through to the stored choice
  var saved = readHostStore(HOST_THEME_KEY), theme = saved && saved.state && saved.state.theme;
  if (theme === 'dark') return 'dark';
  if (theme === 'white' || theme === 'light') return 'light';
  return theme === 'auto' || !theme ? osTheme() : 'light';
}
var THEME_ICONS = {
  system: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  dark: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'
};
function themeName(mode) { return mode === 'dark' ? t('theme.dark') : mode === 'light' ? t('theme.light') : t('theme.system'); }
function paintTheme(next) {
  var root = document.documentElement;
  if (next === 'light') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', next);
}
// The theme changes in a single step, with no colour animation. Controls carry their own colour transitions
// (0.15s) while cards and the page do not, which made them change at different times; so for the swap every
// transition is switched off (see [data-theme-switching] in the CSS) and restored right after the new colours
// have been painted. Normal hover/focus transitions are unaffected.
var themeSwitchTimer = 0;
function swapTheme(next) {
  var root = document.documentElement, current = root.getAttribute('data-theme') || 'light';
  if (current === next) return;
  root.setAttribute('data-theme-switching', '');
  void root.offsetWidth; // commit "no transitions" before the colours change
  paintTheme(next);
  void root.offsetWidth; // resolve the new colours while transitions are still off
  clearTimeout(themeSwitchTimer);
  themeSwitchTimer = setTimeout(function() { root.removeAttribute('data-theme-switching'); }, 80);
}
function applyTheme() {
  var next = themeMode === 'system' ? hostTheme() : themeMode, root = typeof document !== 'undefined' && document.documentElement;
  if (root && root.setAttribute) { if (root.hasAttribute('data-theme-ready')) swapTheme(next); else { paintTheme(next); root.setAttribute('data-theme-ready', ''); } }
  var after = THEME_MODES[(THEME_MODES.indexOf(themeMode) + 1) % THEME_MODES.length];
  eachNode('.theme-toggle', function(btn) {
    var label = t('theme.label', { mode: themeName(themeMode), next: themeName(after) });
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
    btn.setAttribute('data-theme-mode', themeMode);
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + THEME_ICONS[themeMode] + '</svg>';
  });
}
function setThemeMode(mode) {
  if (THEME_MODES.indexOf(mode) < 0 || mode === themeMode) return;
  themeMode = mode;
  try { localStorage.setItem(THEME_KEY, mode); } catch (e) {}
  applyTheme();
}
function initThemeControls() {
  applyTheme();
  eachNode('.theme-toggle', function(btn) {
    btn.addEventListener('click', function() {
      setThemeMode(THEME_MODES[(THEME_MODES.indexOf(themeMode) + 1) % THEME_MODES.length]);
    });
  });
  window.addEventListener('storage', function(e) {
    if (!e) return;
    if (e.key === THEME_KEY) { themeMode = readThemeMode(); applyTheme(); }
    else if (e.key === HOST_THEME_KEY) applyTheme();
  });
  try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) {}
  try {
    if (window.parent && window.parent !== window) {
      new MutationObserver(applyTheme).observe(window.parent.document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }
  } catch (e) {}
}

// State management
var state = {
  currentPreset: 'today',
  apiKeyPage: 0,
  fromRFC3339: '',
  toRFC3339: '',
  provider: '',
  endpoint: '',
  model: '',
  clientKeyTag: '',
  status: '',
  cursor: null,
  hasMore: false,
  records: [],
  recordsTotal: null,
  recordsPagedMode: false,
  recordsExpanded: false,
  recordsPage: 1,
  pageSize: 20,
  targetRecordsPage: null,
  drawerOpener: null,
  requestID: 0,
  pageRequestID: 0,
  pollTimer: null,
  inFlight: false,
  abortCtrl: null,
  pageAbortCtrl: null,
  hasLoadedData: false,
  serverSnapshot: null,
  snapshotFilterKey: '',
  pendingChanges: null,
  openRecord: null,
  authFilesByIndex: Object.create(null),
  authFilesLoadedAt: 0,
  authFilesFailedAt: 0,
  authFilesInFlight: false,
  authFilesAbortCtrl: null,
  authFilesEpoch: 0
};

// Adaptive polling intervals (ms) for usage-audit dashboard
// today with records within 2m => 30s; activity today but older => 90s;
// quiet today => 5m; historical presets => 10m.
var UA_POLL_RECENT_MS  = 30000;   // today, latest record within 2 min
var UA_POLL_ACTIVE_MS  = 90000;   // today, activity but older
var UA_POLL_QUIET_MS   = 300000;  // today, no records
var UA_POLL_HISTORY_MS = 600000;  // historical preset
var UA_POLL_RETRY_MS   = 120000;  // retry after failure
var UA_POLL_MAX_MS     = 600000;  // 10m cap
var UA_FETCH_TIMEOUT_MS = 20000;   // requests must not leave the UI loading indefinitely

// Escapes text for the rare static HTML-string fallback. Dynamic API data is
// rendered with textContent/title instead, so quote characters never cross an
// HTML attribute boundary.
function esc(str) {
  if (str == null) return '';
  return String(str).replace(/[&<>"']/g, function(ch) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
  });
}

// Exact number formatter: comma-grouped integer. KPI/records/breakdowns must
// NEVER use compact K/M/B notation; every figure is shown in full precision.
// null/undefined/NaN => '—'
// 0 => '0'
// negative => '-1,234'
// integer, grouped per the UI locale (en-US and ko-KR both group with commas)
function formatExactNumber(num) {
  if (num === null || num === undefined || typeof num === 'boolean') return '—';
  if (typeof num === 'string' && !num.trim()) return '—';
  var n = Number(num);
  if (!isFinite(n)) return '—';
  var loc = uiLocale();
  var cache = formatExactNumber.cache || (formatExactNumber.cache = {});
  var fmt = cache[loc] || (cache[loc] = new Intl.NumberFormat(loc));
  return fmt.format(Math.round(n) || 0);
}

// Mode helpers: thinking effort and served service tier for a usage record.
var THINKING_OFF = {'': 1, none: 1, off: 1, disabled: 1, '0': 1};
var THINKING_GENERIC = {auto: 1, enabled: 1, on: 1, true: 1};
function recordThinking(rec) {
  var effort = (rec.reasoning_effort != null ? String(rec.reasoning_effort) : '').trim().toLowerCase();
  var tokens = Number(rec.reasoning) || 0;
  if (effort && !THINKING_OFF[effort]) return {active: true, effort: THINKING_GENERIC[effort] ? '' : effort, tokens: tokens};
  if (!effort && tokens > 0) return {active: true, effort: '', tokens: tokens, inferred: true};
  return {active: false, tokens: tokens};
}
function recordTier(rec) {
  var requested = String(rec.service_tier || '').trim().toLowerCase();
  var actual = String(rec.response_service_tier || rec.effective_service_tier || rec.service_tier || '').trim().toLowerCase();
  return {requested: requested, actual: actual};
}
function tierLabel(tier) { return tier === 'fast' ? t('tier.fast') : tier === 'priority' ? t('tier.priority') : tier === 'standard' ? t('tier.standard') : tier; }
function recordModelMeta(rec) {
  var parts = [], tips = [], th = recordThinking(rec), tier = recordTier(rec);
  if (th.active) {
    parts.push(th.effort || 'thinking');
    if (th.tokens > 0) tips.push(t('badge.thinkingTip', {n: formatExactNumber(th.tokens)}));
  }
  if (tier.actual === 'fast' || tier.actual === 'priority' || tier.actual === 'flex') parts.push(tier.actual);
  if (!parts.length) return null;
  var text = parts.join(' · ');
  return {text: text, title: tips.length ? text + ' (' + tips.join(', ') + ')' : text};
}

// Match known provider IDs only. A compatible transport is not an OpenAI account.
function providerMark(value) {
  switch (String(value || '').trim().toLowerCase()) {
    case 'claude': case 'anthropic': case 'claude:api': return 'claude';
    case 'codex': case 'openai': case 'openai-api': return 'openai';
    case 'antigravity': case 'agy': return 'antigravity';
    case 'gemini': case 'gemini-cli': case 'gemini cli': case 'google': return 'gemini';
    case 'mistral': case 'mistral-vibe': case 'mistral-api': case 'mistral vibe': case 'mistral api':
    case 'openai-compatible-mistral-api': return 'mistral';
    case 'deepseek': return 'deepseek';
    case 'qwen': return 'qwen';
    case 'z.ai': case 'zai': return 'zai';
    default: return '';
  }
}

// Only model-only views use model families; request rows show the actual provider.
function modelMark(value) {
  var match = /^(claude|gpt|gemini|mistral|deepseek|qwen|glm|zai)(?:[-.0-9]|$)/i.exec(String(value || ''));
  if (!match) return '';
  var family = match[1].toLowerCase();
  return family === 'gpt' ? 'openai' : family === 'glm' ? 'zai' : family;
}

// Provider display mapper: trims/lowers and turns compatible-b.ai aliases into "b.ai"
function formatProvider(val) {
  if (!val) return '-';
  var s = String(val).trim();
  var low = s.toLowerCase();
  switch (low) {
    case 'claude': return 'Claude';
    case 'anthropic': return 'Anthropic';
    case 'codex': return 'Codex';
    case 'openai': return 'OpenAI';
    case 'antigravity': case 'agy': return 'Antigravity';
    case 'gemini': return 'Gemini';
    case 'gemini-cli': return 'Gemini CLI';
    case 'mistral': case 'mistral-vibe': case 'mistral vibe': case 'mistral api':
    case 'openai-compatible-mistral-api': case 'mistral-api': return 'Mistral';
  }
  if (low === 'openai compatible-b.ai' || low === 'compatible-b.ai' || low === 'openai-compatible-b.ai') {
    return 'b.ai';
  }
  return s;
}

function formatLatency(ms) {
  if (ms === null || ms === undefined || ms === '') return '-';
  var n = Number(ms);
  if (!Number.isFinite(n) || n < 0) return '-';
  if (n > 1000000) { // nanoseconds
    n = Math.round(n / 1000000);
  }
  if (n >= 1000) {
    return (n / 1000).toFixed(2) + 's';
  }
  return Math.round(n) + 'ms';
}

// A YYYY-MM-DD bucket key is a calendar date (already in the viewer's zone on the server side):
// format it in UTC so no timezone shift can move it to a neighbouring day.
function formatCalendarDay(key, options) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
  if (!m) return String(key || '');
  var opts = { timeZone: 'UTC' };
  for (var k in options) opts[k] = options[k];
  try { return new Intl.DateTimeFormat(uiLocale(), opts).format(new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))); } catch (e) { return m[2] + '-' + m[3]; }
}
function formatDateTime(val) {
  if (!val) return '-';
  try {
    var d = new Date(val);
    if (!isNaN(d.getTime())) {
      return d.toLocaleString(uiLocale());
    }
  } catch (e) {}
  return String(val);
}

// Tabs switching in left panel
function switchTab(targetId, btn) {
  var panes = document.querySelectorAll('.tab-pane');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab-btn'));
  var section = document.getElementById('breakdownSection');
  var from = -1, to = tabs.indexOf(btn);
  tabs.forEach(function(t, i) { if (t.classList.contains('active')) from = i; });
  // Same contract as dohwi-ui Tabs: the new panel enters from the side it sits on.
  if (section && from >= 0 && to >= 0 && from !== to) {
    section.style.setProperty('--tab-index', String(to));
    section.style.setProperty('--tabs-enter-x', (to > from ? 4 : -4) + 'px');
    section.setAttribute('data-tabs-direction', to > from ? 'forward' : 'backward');
  }
  panes.forEach(function(pane) { pane.classList.toggle('active', pane.id === targetId); });
  tabs.forEach(function(t) { var selected = t === btn; t.classList.toggle('active', selected); t.setAttribute('aria-selected', selected ? 'true' : 'false'); t.setAttribute('data-state', selected ? 'active' : 'inactive'); t.tabIndex = selected ? 0 : -1; });
  if (targetId === 'tab-api-key' && lastSummaryData) renderAPIKeyBreakdown();
  if (btn) btn.focus();
}
function computePresetDates(preset) {
  var now = new Date(), start = new Date(now.getFullYear(), now.getMonth(), now.getDate()), end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  if (preset === 'yesterday') { start.setDate(start.getDate() - 1); end = new Date(start.getFullYear(), start.getMonth(), start.getDate(), 23, 59, 59, 999); }
  else if (preset === '7d') start.setDate(start.getDate() - 6); else if (preset === '30d') start.setDate(start.getDate() - 29);
  else if (preset === 'month') start = new Date(now.getFullYear(), now.getMonth(), 1); else if (preset !== 'today') return null;
  return { from: start.toISOString(), to: end.toISOString() };
}
function setPreset(preset) {
  state.currentPreset = preset;
  if (window.renderDashboardPresets) window.renderDashboardPresets();
  else document.querySelectorAll('#presetGroup .preset-btn').forEach(function(btn) { var active = btn.getAttribute('data-preset') === preset; btn.classList.toggle('active', active); btn.setAttribute('aria-checked', active ? 'true' : 'false'); btn.setAttribute('data-state', active ? 'checked' : 'unchecked'); btn.tabIndex = active ? 0 : -1; });
  setFilterValidation('');
  syncPeriodInputs();
  updateActiveFilterBadge();
  if (preset !== 'custom') { state.recordsExpanded = false; loadData(false); }
}
function formatLocalDate(value) {
  var date = new Date(value);
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
}
function syncPeriodInputs() {
  var custom = state.currentPreset === 'custom';
  var bounds = custom ? null : computePresetDates(state.currentPreset);
  if (bounds) { state.fromRFC3339 = bounds.from; state.toRFC3339 = bounds.to; }
  var from = DOM.filterFromDate || document.getElementById('filterFromDate'), to = DOM.filterToDate || document.getElementById('filterToDate');
  [from, to].forEach(function(input, index) {
    if (!input) return;
    input.disabled = !custom;
    // Starting custom editing preserves the displayed query, not stale hidden dates.
    if (!custom || !input.value) {
      var value = index === 0 ? state.fromRFC3339 : state.toRFC3339;
      if (value) input.value = formatLocalDate(value);
    }
  });
}
function setFilterValidation(message) {
  var from = DOM.filterFromDate || document.getElementById('filterFromDate'), to = DOM.filterToDate || document.getElementById('filterToDate');
  [from, to].forEach(function(input) { if (input) input.setCustomValidity(message || ''); });
  if (message) showError(message, false); else clearError();
}
var knownProviders = {};
var knownEndpoints = {};
var knownModels = {};
var knownApiKeys = Object.create(null);

function formatClientKeyTag(tag) {
  return tag === 'unknown' ? t('apiKey.unknown') : tag;
}
function addClientKeyTag(tag) {
  if (tag === 'unknown' || (typeof tag === 'string' && /^[A-Za-z0-9_-]{12}$/.test(tag))) knownApiKeys[tag] = true;
}

// Keep route IDs in records/details and the wire API, but group provider-facing controls.
function providerGroup(value) {
  return providerMark(value) === 'mistral' ? 'mistral' : value;
}
function groupedProviderStats(rows) {
  var result = [], mistral;
  rows.forEach(function(row) {
    if (!row || providerGroup(row.key || row.provider || row.name) !== 'mistral') {
      result.push(row);
      return;
    }
    if (!mistral) {
      mistral = {key:'mistral', requests:0, failures:0, total_tokens:0};
      result.push(mistral);
    }
    mistral.requests += Number(row.requests || row.count) || 0;
    mistral.failures += Number(row.failures) || 0;
    mistral.total_tokens += Number(row.total_tokens) || 0;
  });
  return result;
}
function addKnownOption(knownMap, value) {
  if (value === null || value === undefined) return;
  var normalized = String(value).trim();
  if (knownMap === knownProviders) normalized = providerGroup(normalized);
  if (normalized && normalized !== '-' && normalized !== 'undefined') knownMap[normalized] = true;
}

function updateSelectTitle(selectEl) {
  if (!selectEl) return;
  var selected = selectEl.selectedOptions && selectEl.selectedOptions[0];
  var nextTitle = selected ? selected.textContent : '';
  if (selectEl.title !== nextTitle) selectEl.title = nextTitle;
}

function populateSelectOptions(selectEl, knownMap, allLabel, selectedValue, formatter) {
  if (!selectEl) return;
  var keys = Object.keys(knownMap);
  if (keys.length > 1) keys.sort(new Intl.Collator(currentLang, { sensitivity: 'base' }).compare);
  var wanted = [['', allLabel || t('all'), false]];
  if (selectedValue && keys.indexOf(selectedValue) === -1) wanted.push([selectedValue, formatter ? formatter(selectedValue) : selectedValue, true]);
  keys.forEach(function(key) { wanted.push([key, formatter ? formatter(key) : key, false]); });
  var current = selectEl.options || selectEl.children || [];
  var same = current.length === wanted.length && wanted.every(function(w, i) {
    return current[i].value === w[0] && current[i].textContent === w[1] && (current[i].dataset.transient === 'true') === w[2];
  });
  function appendOption(value, label, transient) {
    var option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    if (transient) option.dataset.transient = 'true';
    selectEl.appendChild(option);
  }
  if (!same) {
    selectEl.replaceChildren();
    wanted.forEach(function(w) { appendOption(w[0], w[1], w[2]); });
  }
  if (selectEl.value !== (selectedValue || '')) selectEl.value = selectedValue || '';
  updateSelectTitle(selectEl);
}

function extractFilterOptions(summaryData, recordsData) {
  if (summaryData) {
    [['by_provider', knownProviders], ['by_endpoint', knownEndpoints], ['by_model', knownModels]].forEach(function(pair) {
      var list = summaryData[pair[0]];
      if (Array.isArray(list)) list.forEach(function(item) { addKnownOption(pair[1], item && (item.key || item.name)); });
    });
    if (Array.isArray(summaryData.by_api_key)) summaryData.by_api_key.forEach(function(item) {
      if (item) addClientKeyTag(item.key);
    });
    if (Array.isArray(summaryData.summary)) summaryData.summary.forEach(function(item) {
      if (!item) return;
      addKnownOption(knownProviders, item.provider);
      addKnownOption(knownModels, item.model);
    });
    [['providers', knownProviders, ['provider','key','name']], ['endpoints', knownEndpoints, ['endpoint','key','name','executor_type']], ['models', knownModels, ['model','key','name']]].forEach(function(spec) {
      var list = summaryData[spec[0]];
      if (!Array.isArray(list)) return;
      list.forEach(function(item) {
        if (!item) return;
        for (var i = 0; i < spec[2].length; i++) if (item[spec[2][i]]) { addKnownOption(spec[1], item[spec[2][i]]); break; }
      });
    });
  }
  var recs = Array.isArray(recordsData) ? recordsData : (recordsData && Array.isArray(recordsData.records) ? recordsData.records : []);
  recs.forEach(function(record) {
    if (!record) return;
    addClientKeyTag(record.client_key_tag || 'unknown');
    addKnownOption(knownProviders, record.provider || record.Provider);
    addKnownOption(knownEndpoints, record.endpoint || record.executor_type || record.ExecutorType || record.source || record.Source);
    addKnownOption(knownModels, record.model || record.Model || record.alias || record.Alias);
  });
  populateSelectOptions(DOM.filterProvider || document.getElementById('filterProvider'), knownProviders, t('all'), state.provider, formatProvider);
  populateSelectOptions(DOM.filterEndpoint || document.getElementById('filterEndpoint'), knownEndpoints, t('all'), state.endpoint);
  populateSelectOptions(DOM.filterModel || document.getElementById('filterModel'), knownModels, t('all'), state.model);
  populateSelectOptions(DOM.filterApiKey || document.getElementById('filterApiKey'), knownApiKeys, t('all'), state.clientKeyTag, formatClientKeyTag);
}

function updateActiveFilterBadge() {
  var badge = DOM.activeFilterBadge || document.getElementById('activeFilterBadge');
  var textEl = DOM.activeFilterText || document.getElementById('activeFilterText');
  var conditions = [];
  if (state.currentPreset !== 'today') conditions.push(t('period.' + state.currentPreset));
  if (state.provider) conditions.push('Provider: ' + formatProvider(state.provider));
  if (state.endpoint) conditions.push('Endpoint: ' + state.endpoint);
  if (state.model) conditions.push('Model: ' + state.model);
  if (state.clientKeyTag) conditions.push(t('lbl.apiKey') + ': ' + formatClientKeyTag(state.clientKeyTag));
  if (state.status) conditions.push(state.status === 'failed' ? t('status.failed') : t('status.success'));
  var active = conditions.length > 0;
  var description = conditions.length ? conditions.join(' · ') : t('filter.default');
  if (textEl) textEl.textContent = description;
  if (badge) { badge.classList.toggle('is-visible', active); badge.tabIndex = 0; badge.setAttribute('aria-label', t('filter.activeAriaFull', { d: description })); }
}

function applyFilters() {
  var from = DOM.filterFromDate || document.getElementById('filterFromDate'), to = DOM.filterToDate || document.getElementById('filterToDate');
  if (state.currentPreset === 'custom') {
    if (!from.value || !to.value) { setFilterValidation(t('validate.both')); (from.value ? to : from).reportValidity(); return; }
    if (from.value > to.value) { setFilterValidation(t('validate.order')); from.reportValidity(); return; }
    setFilterValidation(''); var sParts = from.value.split('-'), eParts = to.value.split('-');
    state.fromRFC3339 = new Date(Number(sParts[0]), Number(sParts[1])-1, Number(sParts[2])).toISOString();
    state.toRFC3339 = new Date(Number(eParts[0]), Number(eParts[1])-1, Number(eParts[2]), 23, 59, 59, 999).toISOString();
  }
  state.clientKeyTag = (DOM.filterApiKey || document.getElementById('filterApiKey')).value;
  state.provider = (DOM.filterProvider || document.getElementById('filterProvider')).value; state.endpoint = (DOM.filterEndpoint || document.getElementById('filterEndpoint')).value; state.model = (DOM.filterModel || document.getElementById('filterModel')).value; state.status = (DOM.filterStatus || document.getElementById('filterStatus')).value;
  state.recordsExpanded = false; updateActiveFilterBadge(); loadData(false);
}
function resetFilters() {
  [DOM.filterProvider || document.getElementById('filterProvider'), DOM.filterEndpoint || document.getElementById('filterEndpoint'), DOM.filterModel || document.getElementById('filterModel'), DOM.filterApiKey || document.getElementById('filterApiKey'), DOM.filterStatus || document.getElementById('filterStatus'), DOM.filterFromDate || document.getElementById('filterFromDate'), DOM.filterToDate || document.getElementById('filterToDate')].forEach(function(input) { input.value = ''; if (input.tagName === 'SELECT') updateSelectTitle(input); });
  state.provider = ''; state.endpoint = ''; state.model = ''; state.clientKeyTag = ''; state.status = ''; setFilterValidation(''); updateActiveFilterBadge(); setPreset('today');
}
function buildQueryString(isRecords, cursor) {
  var params = [];
  if (state.fromRFC3339) params.push('from=' + encodeURIComponent(state.fromRFC3339));
  if (state.toRFC3339) params.push('to=' + encodeURIComponent(state.toRFC3339));
  if (state.provider === 'mistral') params.push('provider_group=mistral');
  else if (state.provider) params.push('provider=' + encodeURIComponent(state.provider));
  if (state.model) params.push('model=' + encodeURIComponent(state.model));
  if (state.clientKeyTag) params.push('client_key_tag=' + encodeURIComponent(state.clientKeyTag));
  if (state.status) params.push('status=' + encodeURIComponent(state.status));
  if (state.endpoint) params.push('endpoint=' + encodeURIComponent(state.endpoint));
  if (!isRecords) {
    params.push('tz_offset=' + encodeURIComponent(String(new Date().getTimezoneOffset())));
    try {
      var timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (timeZone) params.push('time_zone=' + encodeURIComponent(timeZone));
    } catch (_) {}
  }
  if (isRecords) {
    params.push('limit=20');
    if (cursor) {
      params.push('cursor=' + encodeURIComponent(cursor));
    }
  }
  return params.length > 0 ? ('?' + params.join('&')) : '';
}

function showError(msg, retryable) { var box = DOM.errorBox || document.getElementById('errorBox'), text = DOM.errorMessage || document.getElementById('errorMessage'), retry = DOM.retryLoadBtn || document.getElementById('retryLoadBtn'); if (text) text.textContent = msg || t('err.unavailable'); if (retry) retry.classList.toggle('is-hidden', retryable === false); if (box) box.classList.remove('is-hidden'); }
function clearError() { var box = DOM.errorBox || document.getElementById('errorBox'), text = DOM.errorMessage || document.getElementById('errorMessage'); if (box) box.classList.add('is-hidden'); if (text) text.textContent = ''; }
// API errors carry a stable machine code next to the English message: known codes are shown in the
// UI language (err.<code>), anything else falls back to the server's message.
function apiErrorText(parsed, fallback) {
  var code = parsed && typeof parsed.code === 'string' ? parsed.code : '', key = 'err.' + code;
  if (code && /^[a-z0-9_]+$/.test(code) && Object.prototype.hasOwnProperty.call(I18N.en, key)) return t(key);
  return (parsed && (parsed.message || parsed.error)) || fallback;
}
function safeErrorMessage(response) { return response.text().then(function(text) { var fallback = t('err.http', { s: response.status }); if (!text) return fallback; try { var parsed = JSON.parse(text); text = apiErrorText(parsed, fallback); } catch (_) {} return String(text).replace(/\s+/g, ' ').slice(0, 300) || fallback; }); }
// Snapshot comparison is only performed for a repeated server query. Filter-driven
// queries reset the baseline, so a UI rerender never looks like a data change.
function snapshotFilterKey() { return [state.currentPreset,state.fromRFC3339,state.toRFC3339,state.provider,state.endpoint,state.model,state.clientKeyTag,state.status].join('|'); }
function makeUsageSnapshot(summary, records) {
  var snap={ values:{}, rows:{} };
  if (summary) {
    var hasTotal=typeof summary.total_count==='number', total=hasTotal?summary.total_count:0, failures=0, tokens=0, input=0, fresh=0, output=0, reasoning=0, cached=0;
    (Array.isArray(summary.summary)?summary.summary:[]).forEach(function(item){item=item||{}; failures+=Number(item.failures)||0;tokens+=Number(item.total_tokens)||0;input+=Number(item.input_tokens)||0;fresh+=Number(item.fresh_input_tokens)||0;output+=Number(item.output_tokens)||0;reasoning+=Number(item.reasoning_tokens)||0;cached+=Number(item.cached_tokens)||0; if(!hasTotal)total+=Number(item.requests)||0;});
    snap.values={ requests:total, failures:failures, tokens:tokens, input:input, fresh:fresh, output:output, reasoning:reasoning, cached:cached };
    [['provider',summary.by_provider],['endpoint',summary.by_endpoint],['model',summary.by_model],['apiKey',summary.by_api_key]].forEach(function(pair){(Array.isArray(pair[1])?pair[1]:[]).forEach(function(row){row=row||{};var rawKey=String(row.key||row[pair[0]]||row.name||row.endpoint||row.source||row.executor_type||''); if(!rawKey) return; var key=pair[0]+':'+rawKey;snap.rows[key]={requests:Number(row.requests||row.count)||0,failures:Number(row.failures)||0,tokens:Number(row.total_tokens)||0};});});
  }
  (Array.isArray(records)?records:(records&&records.records)||[]).forEach(function(row,index){row=row||{};var key=String(row.id||row.request_id||row.requested_at||row.t||row.Timestamp||index);snap.rows['record:'+key]=!!(row.failed||row.Failed);}); return snap;
}
function usageTone(before, after, badWhenUp) { if (before === after) return ''; if (typeof before==='number' && typeof after==='number') return ((after>before) !== !!badWhenUp)?'flash-good':'flash-bad'; return 'flash-neutral'; }
function diffUsageSnapshots(previous, next) { if(!previous)return {values:{},rows:{},records:{}}; var changes={values:{},rows:{},records:{}};Object.keys(next.values).forEach(function(key){if(previous.values[key]!==undefined&&previous.values[key]!==next.values[key])changes.values[key]=usageTone(previous.values[key],next.values[key],key==='failures');});Object.keys(next.rows).forEach(function(key){var before=previous.rows[key], after=next.rows[key];if(before===undefined||after===undefined)return;if(key.indexOf('record:')===0){if(before!==after)changes.records[key]='flash-neutral';return;}['requests','failures','tokens'].forEach(function(field){if(before[field]!==after[field])changes.rows[key+':'+field]=usageTone(before[field],after[field],field==='failures');});});return changes; }
function applyPanelPulse(el) {
  // A refresh can change several counters in one group. Paint the group once.
  if (!el || !el.classList || el._panelPulseTimer) return;
  el.classList.add('panel-pulse');
  el._panelPulseTimer = setTimeout(function() {
    el.classList.remove('panel-pulse');
    el._panelPulseTimer = null;
  },1000);
}
function pulseKPIGroup(el, tone) { if(tone&&el&&el.closest)applyPanelPulse(el.closest('.kpi-group')); }
function flashValue(el, tone, label) { if(!el||!tone)return; var tones=['flash-good','flash-bad','flash-danger','flash-neutral']; if(el._flashTimer)clearTimeout(el._flashTimer); tones.forEach(function(c){el.classList.remove(c);});el.classList.remove('value-flash'); var originalAria=el.getAttribute('aria-label'), originalTitle=el.getAttribute('title'); el.classList.add('value-flash',tone);el.title=label+t('flash.suffix');el.setAttribute('aria-label',(originalAria||el.textContent||label)+t('flash.suffix'));el._flashTimer=setTimeout(function(){el.classList.remove('value-flash');tones.forEach(function(c){el.classList.remove(c);});if(originalTitle===null)el.removeAttribute('title');else el.setAttribute('title',originalTitle);if(originalAria===null)el.removeAttribute('aria-label');else el.setAttribute('aria-label',originalAria);el._flashTimer=null;},1000); }
// computeAdaptivePollMs: determines the next poll delay based on the current
// preset and the freshness of the most recent record.
// - today with record within 2m => 30s
// - today with activity but older => 90s
// - quiet today (no records) => 5m
// - historical presets (yesterday/7d/30d/month/custom) => 10m
function computeAdaptivePollMs(records, preset) {
  var now = Date.now();
  if (state.toRFC3339 && new Date(state.toRFC3339).getTime() < now - 60000) return 0;
  if (preset !== 'today') return UA_POLL_HISTORY_MS;
  if (!records || records.length === 0) return UA_POLL_QUIET_MS;
  var latestMs = 0;
  records.forEach(function(rec) { var rawT = rec.requested_at || rec.t || rec.RequestedAt; var t = rawT ? new Date(rawT).getTime() : 0; if (!isNaN(t) && t > latestMs) latestMs = t; });
  if (!latestMs) return UA_POLL_QUIET_MS;
  return Date.now() - latestMs <= 2 * 60 * 1000 ? UA_POLL_RECENT_MS : UA_POLL_ACTIVE_MS;
}
function scheduleNextPoll(delayMs) {
  if (state.pollTimer) { clearTimeout(state.pollTimer); state.pollTimer = null; }
  if (delayMs <= 0) return; // completed historical range: do not poll
  if (delayMs > UA_POLL_MAX_MS) delayMs = UA_POLL_MAX_MS;
  state.pollTimer = setTimeout(function() {
    state.pollTimer = null;
    if (document.hidden) return; // paused; will reload on visibilitychange
    if (state.recordsPage > 1) return;
    if (!state.inFlight) loadData(false);
  }, delayMs);
}

function setDashboardBusy(busy) {
  var content = DOM.dashboardContent || document.getElementById('dashboardContent');
  if (content) content.setAttribute('aria-busy', busy ? 'true' : 'false');
  // The header refresh icon spins and is disabled while a load is in flight.
  var btn = document.getElementById('refreshBtn');
  if (btn) { btn.disabled = !!busy; if (busy) btn.classList.add('is-spinning'); else btn.classList.remove('is-spinning'); }
}

function renderSkeletons() {
  var skeleton = DOM.usageSkeleton || document.getElementById('usageSkeleton');
  var dataContent = DOM.usageDataContent || document.getElementById('usageDataContent');
  if (skeleton) {
    skeleton.classList.add('is-visible');
    skeleton.setAttribute('aria-hidden', 'false');
  }
  if (dataContent) dataContent.classList.add('is-loading');
  scheduleDailyChartRedraw();
  setDashboardBusy(true);
}

function hideSkeletons() {
  var skeleton = DOM.usageSkeleton || document.getElementById('usageSkeleton');
  var dataContent = DOM.usageDataContent || document.getElementById('usageDataContent');
  if (skeleton) {
    skeleton.classList.remove('is-visible');
    skeleton.setAttribute('aria-hidden', 'true');
  }
  if (dataContent) dataContent.classList.remove('is-loading');
}

// ── Management authentication ───────────────────────────────────────────────
// Data lives under /v0/management/..., which the host protects with the management
// key. The page itself is an unauthenticated static shell, so the operator types the
// key once; it is kept only in this tab's session storage and sent as a Bearer header
// (never in a URL). Without a key no data request is sent at all, which also keeps
// the host's failed-attempt counter from banning the operator's IP.
var MGMT_BASE = '/v0/management/plugins/usage-audit';
var AUTH_FILES_URL = '/v0/management/auth-files';
var AUTH_FILES_TTL_MS = 60000;
var AUTH_FILES_RETRY_MS = 60000;
var KEY_STORAGE = 'cpa_usage_audit_mgmt_key';
var mgmtKey = '';
// The host counts every rejected request toward a 5-strike IP ban. A key is therefore
// written to session storage only after the host accepted it, and until then the
// summary and records requests are sent one after the other (a wrong key costs one
// strike per attempt, not two).
var keyVerified = false;
function readStoredKey() { try { return sessionStorage.getItem(KEY_STORAGE) || ''; } catch (e) { return ''; } }
function writeStoredKey(key) { try { if (key) sessionStorage.setItem(KEY_STORAGE, key); else sessionStorage.removeItem(KEY_STORAGE); } catch (e) {} }
// Read-only reuse of the key the host Management Center already keeps for this origin
// (HOST_AUTH_KEY, optionally obfuscated as enc::v1:: / enc::v2::). This page never writes
// it back or keeps its own persistent copy. Any failure just means "ask the operator".
var HOST_AUTH_KEY = 'cli-proxy-auth';
var hostKeyFromStore = false; // true while the active key came from the host, not the form
var hostKeyRejected = false;  // set after a host key was refused, so we never retry it
// Parsed value of one of the host's own entries, undoing its optional enc::v1:: / enc::v2:: encoding.
function readHostStore(name) {
  try {
    var raw = localStorage.getItem(name);
    if (!raw) return null;
    var m = /^enc::v([12])::/.exec(raw);
    if (m) {
      var scope = m[1] === '2' ? 'v2|' + location.host : location.host + '|' + navigator.userAgent;
      var secret = new TextEncoder().encode('cli-proxy-api-webui::secure-storage|' + scope);
      var bin = atob(raw.slice(m[0].length));
      var bytes = Uint8Array.from(bin, function(c, i) { return c.charCodeAt(0) ^ secret[i % secret.length]; });
      raw = new TextDecoder().decode(bytes);
    }
    return JSON.parse(raw);
  } catch (e) { return null; }
}
function readHostKey() {
  try {
    var saved = readHostStore(HOST_AUTH_KEY), auth = saved && (saved.state || saved);
    if (!auth || !auth.managementKey || auth.rememberPassword === false) return '';
    // A key saved for another server must not be sent to this one.
    if (auth.apiBase && new URL(auth.apiBase, location.origin).origin !== location.origin) return '';
    return String(auth.managementKey).trim();
  } catch (e) { return ''; }
}
function authError() { var err = new Error('auth'); err.authRequired = true; return err; }
function showAuthGate(messageKey) {
  if (state.pollTimer) { clearTimeout(state.pollTimer); state.pollTimer = null; }
  if (state.abortCtrl) { state.abortCtrl.abort(); state.abortCtrl = null; }
  state.inFlight = false;
  clearError();
  var gate = document.getElementById('authGate'), content = DOM.dashboardContent || document.getElementById('dashboardContent');
  var message = document.getElementById('authMessage'), input = document.getElementById('authKeyInput');
  var heading = document.getElementById('pageHeading');
  if (content) content.classList.add('is-hidden');
  // The dashboard title and subtitle have nothing to describe until a key is accepted.
  if (heading) heading.classList.add('is-hidden');
  if (gate) gate.classList.remove('is-hidden');
  if (message) { message.textContent = messageKey ? t(messageKey) : ''; message.classList.toggle('is-hidden', !messageKey); }
  if (input) {
    // A failed key keeps what was typed (so a typo can be fixed) and is marked invalid; a plain prompt starts empty.
    if (!messageKey) input.value = '';
    if (messageKey) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    try { input.focus(); } catch (e) {}
  }
}
function hideAuthGate() {
  var gate = document.getElementById('authGate'), content = DOM.dashboardContent || document.getElementById('dashboardContent');
  var heading = document.getElementById('pageHeading');
  if (gate) gate.classList.add('is-hidden');
  if (heading) heading.classList.remove('is-hidden');
  if (content) content.classList.remove('is-hidden');
}
function dropKeyAndPrompt() {
  // A refused host key is not retried on this page load: every rejection counts toward the host's IP ban.
  if (hostKeyFromStore) hostKeyRejected = true;
  hostKeyFromStore = false;
  resetAuthFilesCache();
  mgmtKey = ''; keyVerified = false; writeStoredKey(''); showAuthGate('auth.invalid');
}
function initAuthGate() {
  mgmtKey = readStoredKey();
  keyVerified = !!mgmtKey; // only keys the host already accepted are ever stored
  if (!mgmtKey && !hostKeyRejected) {
    mgmtKey = readHostKey();
    hostKeyFromStore = !!mgmtKey; // not yet verified: requests stay sequential
  }
  var form = document.getElementById('authForm');
  if (!form) return;
  form.addEventListener('submit', function(e) {
    e.preventDefault();
    var input = document.getElementById('authKeyInput'), value = input ? String(input.value || '').trim() : '';
    if (!value) { showAuthGate('auth.empty'); return; }
    resetAuthFilesCache();
    mgmtKey = value; keyVerified = false; hostKeyFromStore = false;
    if (input) input.removeAttribute('aria-invalid');
    hideAuthGate();
    state.hasLoadedData = false; state.recordsExpanded = false;
    loadData(false, true);
  });
}

function normalizeAuthIndex(v) {
  if (v === null || v === undefined) return '';
  return String(v).trim();
}
function isApiKeyAuthKind(v) {
  var norm = String(v || '').trim().toLowerCase();
  return norm === 'api_key' || norm === 'apikey' || norm === 'api-key';
}
function parseAuthFilesIndex(data) {
  var list = Array.isArray(data) ? data : (data && Array.isArray(data.files) ? data.files : []);
  var map = Object.create(null);
  for (var i = 0; i < list.length; i++) {
    var item = list[i];
    if (!item || typeof item !== 'object') continue;
    var idx = normalizeAuthIndex(item.auth_index);
    if (!idx) continue;
    var accountType = item.account_type != null ? String(item.account_type).trim() : '';
    var rawAccount = item.account != null ? String(item.account).trim() : '';
    // CLIProxyAPI's Auth.AccountInfo() returns the raw upstream API key as `account`
    // for api_key auths — drop it at parse time so secrets never enter cache or DOM.
    var safeAccount = isApiKeyAuthKind(accountType) ? '' : rawAccount;
    // Whitelist non-secret routing metadata only (never persist paths, tokens, or API keys).
    map[idx] = {
      name: item.name != null ? String(item.name).trim() : '',
      email: item.email != null ? String(item.email).trim() : '',
      account: safeAccount,
      accountType: accountType,
      label: item.label != null ? String(item.label).trim() : '',
      provider: item.provider != null ? String(item.provider).trim() : '',
      type: item.type != null ? String(item.type).trim() : '',
      runtimeOnly: !!item.runtime_only,
      disabled: !!item.disabled,
      status: item.status != null ? String(item.status).trim() : ''
    };
  }
  return map;
}
function resetAuthFilesCache() {
  state.authFilesEpoch++;
  if (state.authFilesAbortCtrl) { state.authFilesAbortCtrl.abort(); state.authFilesAbortCtrl = null; }
  state.authFilesByIndex = Object.create(null);
  state.authFilesLoadedAt = 0;
  state.authFilesFailedAt = 0;
  state.authFilesInFlight = false;
}
function ensureAuthFiles(force) {
  // Never probe /v0/management/auth-files before a 2xx has verified mgmtKey,
  // so a wrong key only costs a single strike toward the host's IP ban.
  if (!mgmtKey || !keyVerified) return;
  var now = Date.now();
  if (state.authFilesInFlight) {
    if (!force) return;
    if (state.authFilesAbortCtrl) { state.authFilesAbortCtrl.abort(); state.authFilesAbortCtrl = null; }
  }
  if (!force) {
    if (state.authFilesLoadedAt && (now - state.authFilesLoadedAt) < AUTH_FILES_TTL_MS) return;
    if (!state.authFilesLoadedAt && state.authFilesFailedAt && (now - state.authFilesFailedAt) < AUTH_FILES_RETRY_MS) return;
  }
  var epoch = ++state.authFilesEpoch;
  var ctrl = new AbortController();
  state.authFilesAbortCtrl = ctrl;
  state.authFilesInFlight = true;
  fetchWithTimeout(AUTH_FILES_URL, ctrl.signal).then(function(data) {
    if (epoch !== state.authFilesEpoch) return;
    state.authFilesAbortCtrl = null;
    state.authFilesInFlight = false;
    state.authFilesByIndex = parseAuthFilesIndex(data);
    state.authFilesLoadedAt = Date.now();
    state.authFilesFailedAt = 0;
    try { refreshOpenRecordDetail(); } catch (e) {}
  }, function(err) {
    if (epoch !== state.authFilesEpoch) return;
    state.authFilesAbortCtrl = null;
    state.authFilesInFlight = false;
    if (err && err.authRequired) { dropKeyAndPrompt(); return; }
    if (ctrl.signal.aborted) return;
    state.authFilesFailedAt = Date.now();
    try { refreshOpenRecordDetail(); } catch (e) {}
  });
}

function fetchWithTimeout(url, signal) {
  if (!mgmtKey) return Promise.reject(authError());
  var timedOut = false, timeoutCtrl = new AbortController(), timeout = setTimeout(function() { timedOut = true; timeoutCtrl.abort(); }, UA_FETCH_TIMEOUT_MS), relayAbort = function() { timeoutCtrl.abort(); };
  signal.addEventListener('abort', relayAbort, { once: true });
  return fetch(url, { signal: timeoutCtrl.signal, mode: 'same-origin', cache: 'no-store', credentials: 'omit', redirect: 'error', headers: { 'Authorization': 'Bearer ' + mgmtKey } }).then(function(response) { if (response.status === 401 || response.status === 403) throw authError(); if (!response.ok) return safeErrorMessage(response).then(function(message) { throw new Error(message); }); return response.json().then(function(data) { if (!keyVerified) { keyVerified = true; writeStoredKey(mgmtKey); var authInput = document.getElementById('authKeyInput'); if (authInput) { authInput.value = ''; authInput.removeAttribute('aria-invalid'); } } return data; }); }).catch(function(err) { if (timedOut) throw new Error(t('err.timeout')); throw err; }).finally(function() { clearTimeout(timeout); signal.removeEventListener('abort', relayAbort); });
}
function loadData(appendRecords, forceReplace) {
  if (!mgmtKey) {
    // Keep what the operator is typing if the gate is already open (e.g. tab refocus).
    var openGate = document.getElementById('authGate');
    if (!openGate || openGate.classList.contains('is-hidden')) showAuthGate('');
    return;
  }
  if (!appendRecords && state.recordsExpanded && !forceReplace && state.hasLoadedData && state.snapshotFilterKey === snapshotFilterKey()) { showError(t('err.expanded')); return; }
  if (state.pageAbortCtrl) { state.pageAbortCtrl.abort(); state.pageAbortCtrl = null; var rp = document.getElementById('recordsPanel'); if (rp) rp.classList.remove('is-page-loading'); }
  if (state.inFlight && state.abortCtrl) state.abortCtrl.abort();
  var requestID = ++state.requestID; state.abortCtrl = new AbortController(); state.inFlight = true;
  if (!appendRecords && !state.hasLoadedData) renderSkeletons(); else setDashboardBusy(true);
  var signal = state.abortCtrl.signal, filterKey = snapshotFilterKey();
  var previous = state.snapshotFilterKey === filterKey ? state.serverSnapshot : null;
  var progressive = !state.hasLoadedData && !appendRecords;
  var summaryUrl = MGMT_BASE + '/data/summary' + buildQueryString(false);
  var recordsUrl = MGMT_BASE + '/data/records' + buildQueryString(true, appendRecords ? state.cursor : null);
  function currentRequest() { return requestID === state.requestID && !signal.aborted; }
  // Independent panels paint as soon as their own response arrives: a slow records
  // request must not hold the token KPIs/chart behind Promise.all (or vice versa).
  var summaryReq = appendRecords ? Promise.resolve(null) : fetchWithTimeout(summaryUrl, signal).then(function(summary) {
    if (summary && Array.isArray(summary.by_provider)) summary.by_provider = groupedProviderStats(summary.by_provider);
    if (!currentRequest() || !progressive) return summary;
    state.pendingChanges=diffUsageSnapshots(previous, makeUsageSnapshot(summary, null));
    renderSummary(summary); state.pendingChanges=null; hideSkeletons();
    return summary;
  });
  var recordsReq = (keyVerified ? fetchWithTimeout(recordsUrl, signal) : summaryReq.then(function() { return fetchWithTimeout(recordsUrl, signal); })).then(function(records) {
    if (!currentRequest() || !progressive) return records;
    state.pendingChanges=appendRecords ? {values:{},rows:{},records:{}} : diffUsageSnapshots(previous, makeUsageSnapshot(null, records));
    renderRecords(records, appendRecords); state.pendingChanges=null; hideSkeletons();
    return records;
  });
  Promise.all([summaryReq, recordsReq]).then(function(data) {
    if (!currentRequest()) return;
    state.inFlight = false; clearError();
    var finalSnapshot = appendRecords ? null : makeUsageSnapshot(data[0], data[1]);
    if (!progressive) {
      state.pendingChanges=appendRecords ? {values:{},rows:{},records:{}} : diffUsageSnapshots(previous, finalSnapshot);
      if (data[0]) renderSummary(data[0]); renderRecords(data[1], appendRecords); state.pendingChanges=null;
    }
    if (!appendRecords) { state.serverSnapshot=finalSnapshot; state.snapshotFilterKey=filterKey; }
    extractFilterOptions(data[0], data[1]); state.hasLoadedData = true; state.lastFetchOk = Date.now(); hideSkeletons(); setDashboardBusy(false);
    if (typeof ensureAuthFiles === 'function') ensureAuthFiles(!!forceReplace);
    if (!appendRecords) scheduleNextPoll(computeAdaptivePollMs(state.records, state.currentPreset));
  }).catch(function(err) {
    if (requestID !== state.requestID) return;
    state.targetRecordsPage = null; // a failed page load must not redirect a later append
    if (err && err.authRequired) { dropKeyAndPrompt(); return; }
    // Prevent the surviving sibling response from painting after this request failed.
    if (state.abortCtrl) state.abortCtrl.abort(); state.pendingChanges=null; state.inFlight = false; setDashboardBusy(false);
    if (err.name !== 'AbortError') { hideSkeletons(); showError(err.message === 'The user aborted a request.' ? t('err.timeout') : t('err.load', { e: err.message })); scheduleNextPoll(UA_POLL_RETRY_MS); }
  });
}
// Render Summary and Aggregations
// NOTE: total_tokens from backend is authoritative.
// cached_tokens may be included in input_tokens or reported separately by a provider.
// reasoning_tokens is provider-reported and may already be in total_tokens.
// NEVER calculate total_tokens from the displayed component fields.
function renderSummary(data) {
  if (!data) return;
  if (state.snapshotFilterKey !== snapshotFilterKey()) state.apiKeyPage = 0;
  lastSummaryData = data;

  var totalCount = (typeof data.total_count === 'number') ? data.total_count : 0;
  var summaryList = Array.isArray(data.summary) ? data.summary : [];

  // Aggregate once across all summary buckets (avoids repeated reduce)
  var generateCount = 0;
  var inputTokens = 0;
  var freshInputTokens = 0;
  var outputTokens = 0;
  // KPI token values are derived from the summary buckets. The backend does
  // not expose additive top-level token fields; total_tokens is authoritative
  // per bucket and is never reconstructed from input/output/cache/reasoning.
  var totalTokens = 0;
  var reasoningTokens = 0;
  var cachedTokens = 0;
  var failures = 0;

  var providerMap = {};
  var modelMap = {};
  var endpointMap = {};
  var dailyMap = {};

  var hasDaily = Array.isArray(data.daily) && data.daily.length > 0;
  var hasByProvider = Array.isArray(data.by_provider) && data.by_provider.length > 0;
  var hasByEndpoint = Array.isArray(data.by_endpoint) && data.by_endpoint.length > 0;
  var hasByModel = Array.isArray(data.by_model) && data.by_model.length > 0;

  if (hasDaily) {
    data.daily.forEach(function(item) {
      var k = item.key || item.date || item.day || item.time || item.t;
      if (!k) return;
      var dateKey = String(k).slice(0, 10);
      dailyMap[dateKey] = {
        date: dateKey,
        requests: Number(item.requests || item.count || 0),
        total: (typeof item.total_tokens === 'number' ? item.total_tokens : 0),
        input: (typeof item.input_tokens === 'number' ? item.input_tokens : 0),
        output: (typeof item.output_tokens === 'number' ? item.output_tokens : 0),
        failures: (typeof item.failures === 'number' ? item.failures : 0),
        cached: (typeof item.cached_tokens === 'number' ? item.cached_tokens : 0),
        reasoning: (typeof item.reasoning_tokens === 'number' ? item.reasoning_tokens : 0)
      };
    });
  }

  summaryList.forEach(function(item) {
    if (!item) return;
    if (typeof item.generate_count === 'number') generateCount += item.generate_count;
    if (typeof item.requests === 'number' && !totalCount) totalCount += item.requests;
    if (typeof item.failures === 'number') failures += item.failures;
    var inp = item.input_tokens || 0;
    var outp = item.output_tokens || 0;
    inputTokens += inp;
    freshInputTokens += (typeof item.fresh_input_tokens === 'number' ? item.fresh_input_tokens : 0);
    outputTokens += outp;
    // Authoritative total token item fallback
    // Missing stored totals are treated as zero; never infer a total.
    totalTokens += (typeof item.total_tokens === 'number' ? item.total_tokens : 0);
    reasoningTokens += (typeof item.reasoning_tokens === 'number' ? item.reasoning_tokens : 0);
    cachedTokens += (typeof item.cached_tokens === 'number' ? item.cached_tokens : 0);

    var p = providerGroup(item.provider) || 'unknown';
    providerMap[p] = (providerMap[p] || { requests: 0, failures: 0, tokens: 0 });
    providerMap[p].requests += (item.requests || 0);
    providerMap[p].failures += (item.failures || 0);
    // total_tokens is authoritative; absent totals are not inferred from input/output.
    providerMap[p].tokens += (typeof item.total_tokens === 'number' ? item.total_tokens : 0);

    var m = item.model || 'unknown';
    modelMap[m] = (modelMap[m] || { requests: 0, failures: 0, tokens: 0 });
    modelMap[m].requests += (item.requests || 0);
    modelMap[m].failures += (item.failures || 0);
    // total_tokens is authoritative; absent totals are not inferred from input/output.
    modelMap[m].tokens += (typeof item.total_tokens === 'number' ? item.total_tokens : 0);

    var timeVal = item.time || item.date || item.day || item.t || item.timestamp;
    if (!hasDaily && timeVal) {
      var dk = String(timeVal).slice(0, 10);
      var daily = dailyMap[dk] || { date: dk, requests: 0, total: 0, input: 0, output: 0, failures: 0, cached: 0, reasoning: 0 };
      daily.requests += (item.requests || 1);
      daily.total += (typeof item.total_tokens === 'number' ? item.total_tokens : 0);
      daily.input += inp;
      daily.output += outp;
      daily.failures += (item.failures || 0);
      daily.cached += (typeof item.cached_tokens === 'number' ? item.cached_tokens : 0);
      daily.reasoning += (typeof item.reasoning_tokens === 'number' ? item.reasoning_tokens : 0);
      dailyMap[dk] = daily;
    }
  });

  // Use cached DOM refs for all KPI updates
  var elTotalCount = DOM.kpiTotalCount;
  elTotalCount.textContent = formatExactNumber(totalCount);
  elTotalCount.setAttribute('title', formatExactNumber(totalCount));
  elTotalCount.setAttribute('aria-label', kvLabel('lbl.requests', formatExactNumber(totalCount)));
  flashValue(elTotalCount, state.pendingChanges && state.pendingChanges.values.requests, t('lbl.requests')); pulseKPIGroup(elTotalCount, state.pendingChanges && state.pendingChanges.values.requests);

  var failRate = (totalCount > 0) ? ((failures / totalCount) * 100).toFixed(1) + '%' : '0.0%';
  DOM.kpiSubFail.textContent = t('kpi.fail', { n: formatExactNumber(failures), r: failRate });
  flashValue(DOM.kpiSubFail, state.pendingChanges && state.pendingChanges.values.failures, t('lbl.failedRequests')); pulseKPIGroup(DOM.kpiSubFail, state.pendingChanges && state.pendingChanges.values.failures);
  DOM.kpiFailureRate.textContent = failRate;
  DOM.kpiSubReq.textContent = t('kpi.gen', { n: formatExactNumber(generateCount) });

  var elTotalTokens = DOM.kpiTotalTokens;
  elTotalTokens.textContent = formatExactNumber(totalTokens);
  elTotalTokens.setAttribute('title', formatExactNumber(totalTokens));
  elTotalTokens.setAttribute('aria-label', kvLabel('lbl.tokens', formatExactNumber(totalTokens)));
  flashValue(elTotalTokens, state.pendingChanges && state.pendingChanges.values.tokens, t('lbl.tokens')); pulseKPIGroup(elTotalTokens, state.pendingChanges && state.pendingChanges.values.tokens);
  if (DOM.kpiSubTokens) DOM.kpiSubTokens.textContent = t('kpi.official');

  var elInputReported = DOM.kpiInputTokens;
  if (elInputReported) {
    elInputReported.textContent = formatExactNumber(inputTokens);
    elInputReported.setAttribute('title', formatExactNumber(inputTokens));
    elInputReported.setAttribute('aria-label', kvLabel('lbl.inputReported', formatExactNumber(inputTokens)));
    flashValue(elInputReported, state.pendingChanges && state.pendingChanges.values.input, t('lbl.inputReported')); pulseKPIGroup(elInputReported, state.pendingChanges && state.pendingChanges.values.input);
  }

  var elInput = DOM.kpiFreshInputTokens;
  if (elInput) {
    elInput.textContent = formatExactNumber(freshInputTokens);
    elInput.setAttribute('title', formatExactNumber(freshInputTokens));
    elInput.setAttribute('aria-label', kvLabel('lbl.fresh', formatExactNumber(freshInputTokens)));
    flashValue(elInput, state.pendingChanges && state.pendingChanges.values.fresh, t('lbl.fresh')); pulseKPIGroup(elInput, state.pendingChanges && state.pendingChanges.values.fresh);
  }

  var elOutput = DOM.kpiOutputTokens;
  if (elOutput) {
    elOutput.textContent = formatExactNumber(outputTokens);
    elOutput.setAttribute('title', formatExactNumber(outputTokens));
    elOutput.setAttribute('aria-label', kvLabel('lbl.output', formatExactNumber(outputTokens)));
    flashValue(elOutput, state.pendingChanges && state.pendingChanges.values.output, t('lbl.output')); pulseKPIGroup(elOutput, state.pendingChanges && state.pendingChanges.values.output);
  }

  var elReason = DOM.kpiReasoningTokens;
  if (elReason) {
    elReason.textContent = formatExactNumber(reasoningTokens);
    elReason.setAttribute('title', formatExactNumber(reasoningTokens));
    elReason.setAttribute('aria-label', kvLabel('lbl.reasoning', formatExactNumber(reasoningTokens)));
    flashValue(elReason, state.pendingChanges && state.pendingChanges.values.reasoning, t('lbl.reasoning')); pulseKPIGroup(elReason, state.pendingChanges && state.pendingChanges.values.reasoning);
  }

  var elCache = DOM.kpiCachedTokens;
  if (elCache) {
    elCache.textContent = formatExactNumber(cachedTokens);
    elCache.setAttribute('title', formatExactNumber(cachedTokens));
    elCache.setAttribute('aria-label', kvLabel('lbl.cache', formatExactNumber(cachedTokens)));
    flashValue(elCache, state.pendingChanges && state.pendingChanges.values.cached, t('lbl.cache')); pulseKPIGroup(elCache, state.pendingChanges && state.pendingChanges.values.cached);
  }

  // Entities compat
  var pCount = hasByProvider ? data.by_provider.length : Object.keys(providerMap).length;
  var mCount = hasByModel ? data.by_model.length : Object.keys(modelMap).length;
  if (DOM.kpiActiveEntities) DOM.kpiActiveEntities.textContent = pCount + ' / ' + mCount;
  if (DOM.kpiSubEntities) DOM.kpiSubEntities.textContent = t('kpi.entities', { p: pCount, m: mCount });

  // Render Daily Trend Chart
  renderChartFromDaily(dailyMap);

  // Render Breakdown Section
  renderBreakdowns({
    hasByProvider: hasByProvider,
    providers: hasByProvider ? data.by_provider : providerMap,
    hasByEndpoint: hasByEndpoint,
    endpoints: hasByEndpoint ? data.by_endpoint : endpointMap,
    hasByModel: hasByModel,
    models: hasByModel ? data.by_model : modelMap
  });
}

function appendText(parent, className, text) { var el = document.createElement('div'); if (className) el.className = className; el.textContent = text; parent.appendChild(el); return el; }
function closeDailyChartTooltip() { var tooltip = DOM.dailyChartTooltip || document.getElementById('dailyChartTooltip'); if (tooltip) tooltip.hidden = true; }
function showDailyChartTooltip(detail, anchor) {
  var tooltip = DOM.dailyChartTooltip || document.getElementById('dailyChartTooltip'); if (!tooltip || !anchor) return;
  tooltip.replaceChildren();
  appendText(tooltip, 'daily-chart-tooltip-title', formatCalendarDay(detail.date, { year: 'numeric', month: 'short', day: 'numeric', weekday: 'short' }));
  appendText(tooltip, '', t('tip.requests') + formatExactNumber(detail.requests)); appendText(tooltip, '', t('tip.total') + formatExactNumber(detail.total));
  appendText(tooltip, '', t('tip.input') + formatExactNumber(detail.input)); appendText(tooltip, '', t('tip.output') + formatExactNumber(detail.output)); appendText(tooltip, '', t('tip.failed') + formatExactNumber(detail.failures));
  appendText(tooltip, 'daily-chart-tooltip-note', t('tip.cache') + formatExactNumber(detail.cached) + ' · ' + t('tip.reasoning') + formatExactNumber(detail.reasoning));
  tooltip.hidden = false; var box = anchor.getBoundingClientRect(), margin = 8;
  var left = Math.max(margin, Math.min(box.left, window.innerWidth - tooltip.offsetWidth - margin)), top = box.top - tooltip.offsetHeight - margin;
  if (top < margin) top = Math.min(window.innerHeight - tooltip.offsetHeight - margin, box.bottom + margin);
  tooltip.style.left = Math.max(margin, left) + 'px'; tooltip.style.top = Math.max(margin, top) + 'px';
}
function dateKeysForSelectedRange(dailyMap) {
  var keys = Object.keys(dailyMap), from = state.fromRFC3339 ? new Date(state.fromRFC3339) : null, to = state.toRFC3339 ? new Date(state.toRFC3339) : null;
  if (!from || !to || isNaN(from) || isNaN(to)) return keys.sort();
  // RFC3339 bounds represent local-day selections. Use local calendar fields so
  // positive/negative timezone offsets do not add an adjacent empty UTC day.
  var current = new Date(from.getFullYear(), from.getMonth(), from.getDate()), last = new Date(to.getFullYear(), to.getMonth(), to.getDate()), result = [];
  while (current <= last) {
    var key = current.getFullYear() + '-' + String(current.getMonth() + 1).padStart(2, '0') + '-' + String(current.getDate()).padStart(2, '0');
    result.push(key);
    if (!dailyMap[key]) dailyMap[key] = { date:key, requests:0, total:0, input:0, output:0, failures:0, cached:0, reasoning:0 };
    current.setDate(current.getDate() + 1);
  }
  return result;
}
var lastDailyChartData = null;
var dailyChartRedrawFrame = null;
function getDailyChartGeometry(days, width) {
  var count = Math.max(1, Math.floor(Number(days) || 1));
  var availableWidth = Number(width);
  if (!Number.isFinite(availableWidth) || availableWidth <= 0) availableWidth = 280;
  var svgWidth = count <= 7 ? availableWidth : Math.max(availableWidth, count * 40 + 36);
  var inset = Math.min(18, svgWidth / 4), slot = (svgWidth - inset * 2) / count;
  var barWidth = Math.min(36, Math.max(16, slot * 0.55));
  var labelStride = Math.max(1, Math.ceil(count / (svgWidth / (count <= 7 ? 44 : 60))));
  var centers = [], labelIndices = [];
  for (var k = 0; k < count; k++) {
    centers.push(inset + (k + 0.5) * slot);
    // Keep endpoint labels, but omit the last intermediate label if it would collide.
    if (k === 0 || k === count - 1 || (k % labelStride === 0 && (count - 1 - k) * slot >= (count <= 7 ? 38 : 60))) labelIndices.push(k);
  }
  return { width: svgWidth, slot: slot, barWidth: barWidth, labelStride: labelStride, centers: centers, labelIndices: labelIndices };
}
function scheduleDailyChartRedraw() {
  if (dailyChartRedrawFrame !== null) cancelAnimationFrame(dailyChartRedrawFrame);
  dailyChartRedrawFrame = requestAnimationFrame(function() {
    dailyChartRedrawFrame = null;
    var card = DOM.chartCard || document.getElementById('chartCard');
    if (card && card.open && lastDailyChartData) renderChartFromDaily(lastDailyChartData);
  });
}
function renderChartFromDaily(dailyMap) {
  var chartCard = DOM.chartCard || document.getElementById('chartCard'), chartArea = DOM.chartArea || document.getElementById('chartArea'), tooltip = DOM.dailyChartTooltip || document.getElementById('dailyChartTooltip');
  lastDailyChartData = dailyMap;
  if (dailyChartRedrawFrame !== null) { cancelAnimationFrame(dailyChartRedrawFrame); dailyChartRedrawFrame = null; }
  var focusedDay = chartArea.contains(document.activeElement) ? document.activeElement.getAttribute('data-day') : null, focusedBar = null;
  chartArea.replaceChildren(); closeDailyChartTooltip(); var days = dateKeysForSelectedRange(dailyMap);
  var summary = DOM.dailyChartSummary || document.getElementById('dailyChartSummary');
  var maxVal = 0, totalRequests = 0;
  days.forEach(function(day) { var requests = Number(dailyMap[day].requests) || 0; maxVal = Math.max(maxVal, requests); totalRequests += requests; });
  if (summary) summary.textContent = totalRequests ? t('chart.summary', { d: days.length, r: formatExactNumber(totalRequests), m: formatExactNumber(maxVal) }) : t('chart.empty');
  chartCard.classList.remove('is-hidden');
  if (!maxVal) { appendText(chartArea, 'chart-empty-state', t('chart.empty')); appendText(chartArea, 'chart-empty-hint', t('chart.empty.hint')); return; }
  var geometry = getDailyChartGeometry(days.length, chartCard.clientWidth > 24 ? chartCard.clientWidth - 24 : 280);
  var svgWidth = geometry.width, svgHeight = 135, barWidth = geometry.barWidth, chartBottom = 110, chartTop = 15;
  var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('width', String(svgWidth)); svg.setAttribute('height', String(svgHeight)); svg.setAttribute('viewBox', '0 0 ' + svgWidth + ' ' + svgHeight); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', t('chart.aria')); svg.setAttribute('aria-describedby', 'dailyChartTooltip');
  var line = document.createElementNS('http://www.w3.org/2000/svg', 'line'); line.setAttribute('x1', '10'); line.setAttribute('x2', String(svgWidth - 10)); line.setAttribute('y1', String(chartBottom)); line.setAttribute('y2', String(chartBottom)); line.setAttribute('class', 'daily-chart-axis'); line.setAttribute('stroke-width', '1'); svg.appendChild(line);
  var focalDay = days[days.length - 1];
  days.forEach(function(day) { if ((Number(dailyMap[day].requests) || 0) === maxVal) focalDay = day; });
  days.forEach(function(day, k) {
    var detail = dailyMap[day], barH = Math.max(6, Math.round(((Number(detail.requests) || 0) / maxVal) * (chartBottom - chartTop)));
    var x = geometry.centers[k] - barWidth / 2, y = chartBottom - barH, rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x',String(x));rect.setAttribute('y',String(y));rect.setAttribute('width',String(barWidth));rect.setAttribute('height',String(barH));rect.setAttribute('rx','3');rect.setAttribute('class','daily-chart-bar' + (day === focalDay ? ' is-focal' : ''));rect.setAttribute('tabindex','0');rect.setAttribute('role','button');rect.setAttribute('data-day',day);rect.setAttribute('aria-describedby','dailyChartTooltip');rect.setAttribute('aria-label',t('chart.bar',{date:detail.date,n:formatExactNumber(detail.requests)}));
    if (day === focusedDay) focusedBar = rect;
    rect.addEventListener('pointerenter',function(){showDailyChartTooltip(detail,rect);});rect.addEventListener('pointerleave',closeDailyChartTooltip);rect.addEventListener('focus',function(){showDailyChartTooltip(detail,rect);});rect.addEventListener('click',function(e){e.stopPropagation();showDailyChartTooltip(detail,rect);});rect.addEventListener('blur',closeDailyChartTooltip);rect.addEventListener('keydown',function(e){if(e.key === 'Enter'||e.key === ' '){e.preventDefault();showDailyChartTooltip(detail,rect);}if(e.key === 'Escape'){e.preventDefault();closeDailyChartTooltip();rect.blur();}}); svg.appendChild(rect);
    if (geometry.slot >= 36) {
      var value=document.createElementNS('http://www.w3.org/2000/svg','text');value.setAttribute('x',String(geometry.centers[k]));value.setAttribute('y',String(y-4));value.setAttribute('text-anchor','middle');value.setAttribute('font-size',geometry.slot >= 64 ? '12' : '11');value.setAttribute('class','daily-chart-value');value.textContent=formatExactNumber(detail.requests);svg.appendChild(value);
    }
    if (geometry.labelIndices.indexOf(k) !== -1) {
      var label=document.createElementNS('http://www.w3.org/2000/svg','text');label.setAttribute('x',String(geometry.centers[k]));label.setAttribute('y',String(chartBottom+14));label.setAttribute('text-anchor','middle');label.setAttribute('font-size','11');label.setAttribute('class','daily-chart-label');label.textContent=formatCalendarDay(detail.date, { month: 'numeric', day: 'numeric' });svg.appendChild(label);
    }
  });
  chartArea.appendChild(svg);
  if (focusedBar) focusedBar.focus({ preventScroll: true });
  closeDailyChartTooltip(); if (tooltip) tooltip.hidden = true;
}
function updateBreakdownTable(mount, rows) {
  var cells = rows.map(function(r) {
    var mark = mount === 'providerAggTableMount' ? providerMark(r.name) :
      mount === 'modelAggTableMount' ? modelMark(r.name) : '';
    var changes=state.pendingChanges&&state.pendingChanges.rows;
    function cell(text,className,field,label) { var key=r.rawKey+':'+field;return {text:text,brand:field?'':mark,className:className,title:field?null:String(r.name),changeKey:field?key:null,tone:field&&changes&&changes[key]||null,label:label}; }
    return {key:r.rawKey,cells:[cell(String(r.name),'cell-ellipsis',null),cell(formatExactNumber(r.requests),'text-right','requests',t('th.requests')),cell(formatExactNumber(r.failures),'text-right','failures',t('th.failed')),cell(formatExactNumber(r.tokens),'text-right','tokens',t('th.tokens'))]};
  });
  if (window.renderDohwiTable) window.renderDohwiTable(mount, cells, t('empty.data'));
  else (window.pendingDohwiTableUpdates = window.pendingDohwiTableUpdates || []).push([mount, cells, t('empty.data')]);
}
// Client keys are independent of upstream auth_index. Render only the visible
// page: the number of distinct clients can be much larger than the model list.
function renderAPIKeyBreakdown() {
  var data = lastSummaryData && lastSummaryData.by_api_key;
  document.getElementById('apiKeyLimit').hidden = data !== null;
  document.getElementById('apiKeyAggTableMount').hidden = data === null;
  var keys = Array.isArray(data) ? data.slice().sort(function(a,b) { return b.requests - a.requests; }) : [];
  var size = 20, pages = Math.max(1, Math.ceil(keys.length / size));
  state.apiKeyPage = Math.max(0, Math.min(state.apiKeyPage, pages - 1));
  var start = state.apiKeyPage * size;
  var rows = keys.slice(start, start + size).map(function(item) {
    return { rawKey: 'apiKey:' + item.key, name: formatClientKeyTag(item.key),
      requests: item.requests, failures: item.failures, tokens: item.total_tokens };
  });
  updateBreakdownTable('apiKeyAggTableMount', rows);
  document.getElementById('apiKeyPager').hidden = pages === 1;
  document.getElementById('apiKeyPage').textContent = (state.apiKeyPage + 1) + ' / ' + pages;
  document.getElementById('apiKeyPrev').disabled = state.apiKeyPage === 0;
  document.getElementById('apiKeyNext').disabled = state.apiKeyPage === pages - 1;
}
function renderBreakdowns(data) {
  var section = DOM.breakdownSection || document.getElementById('breakdownSection'); section.classList.remove('is-hidden');
  function buildRows(source, isArray, nameKey, category) {
    var list = []; if (isArray) list = source.map(function(item) { item=item||{}; var rawName = String(item[nameKey] || item.key || item.name || item.endpoint || item.source || item.executor_type || '-'); return { rawKey:category+':'+rawName, name:category==='provider' ? formatProvider(rawName) : rawName, requests:item.requests || item.count || 0, failures:item.failures || 0, tokens:typeof item.total_tokens === 'number' ? item.total_tokens : 0 }; });
    else Object.keys(source).forEach(function(key) { list.push({ rawKey:category+':'+String(key), name:category==='provider' ? formatProvider(key) : key, requests:source[key].requests, failures:source[key].failures, tokens:source[key].tokens }); });
    return list.sort(function(a,b) { return b.requests-a.requests; });
  }
  updateBreakdownTable('providerAggTableMount', buildRows(data.providers, data.hasByProvider, 'provider', 'provider').slice(0,10));
  updateBreakdownTable('endpointAggTableMount', buildRows(data.endpoints, data.hasByEndpoint, 'endpoint', 'endpoint').slice(0,10));
  updateBreakdownTable('modelAggTableMount', buildRows(data.models, data.hasByModel, 'model', 'model').slice(0,10));
  if (document.getElementById('tab-api-key').classList.contains('active')) renderAPIKeyBreakdown();
  if(state.pendingChanges&&Object.keys(state.pendingChanges.rows||{}).length)applyPanelPulse(section);
}
// Render Records & Pagination (20 records limit, dohwi-ui Table primitives)
// legacy safe text contract: function appendRecordCell; cell.textContent=text; cell.title=title
function renderRecords(data, append) {
  var countBadge=DOM.recordsCountBadge || document.getElementById('recordsCountBadge'), loadMoreBar=DOM.loadMoreBar || document.getElementById('loadMoreBar'), recordsList=[];
  if(Array.isArray(data)){recordsList=data;state.hasMore=false;state.cursor=null;}else if(data&&Array.isArray(data.records)){recordsList=data.records;state.hasMore=!!data.has_more;state.cursor=data.next_cursor||null;}
  if (data && typeof data.total_count === 'number' && data.total_count >= 0) {
    state.recordsTotal = data.total_count;
  } else if (!append) {
    state.recordsTotal = null;
  }
  if(append){
    state.records=state.records.concat(recordsList);
    state.recordsPagedMode=false;
    state.recordsExpanded=true;
    if (state.targetRecordsPage) {
      state.recordsPage = state.targetRecordsPage;
      state.targetRecordsPage = null;
    }
  }else{
    state.records=recordsList;
    state.recordsPagedMode=false;
    state.recordsExpanded=false;
    state.recordsPage=1;
    state.targetRecordsPage=null;
  }
  paintRecords();
}
// 5-page fixed block pagination (no ellipsis):
//   totalPages <= 1: [] (bar hidden)
//   totalPages <= 5: [1..totalPages]
//   totalPages >= 6: contiguous 5-page block (1..5, 6..10, ...; tail pulled back so length is always 5)
function computePaginationSlots(curPage, totalPages) {
  if (!totalPages || totalPages <= 1) return [];
  var blockSize = 5;
  var out = [];
  if (totalPages <= blockSize) {
    for (var i = 1; i <= totalPages; i++) out.push(i);
    return out;
  }
  var start = Math.floor((curPage - 1) / blockSize) * blockSize + 1;
  var end = Math.min(totalPages, start + blockSize - 1);
  if (end - start + 1 < blockSize) {
    start = Math.max(1, end - blockSize + 1);
  }
  for (var p = start; p <= end; p++) out.push(p);
  return out;
}
function resolvedRecordsTotal() {
  if (typeof state.recordsTotal === 'number' && state.recordsTotal >= 0) return state.recordsTotal;
  if (lastSummaryData && typeof lastSummaryData.total_count === 'number' && lastSummaryData.total_count >= 0) return lastSummaryData.total_count;
  return null;
}
// Builds the table from state.records; reused when the language changes.
function paintRecords() {
  var countBadge=DOM.recordsCountBadge || document.getElementById('recordsCountBadge'), loadMoreBar=DOM.loadMoreBar || document.getElementById('loadMoreBar');
  var totalRecords = (state.records && state.records.length) || 0;
  var knownTotal = resolvedRecordsTotal();
  countBadge.textContent=tn('records.count', knownTotal !== null ? knownTotal : totalRecords);
  var pageSize = state.pageSize || 20;
  var start = 0;
  var pageRecords = state.records || [];
  if (!state.recordsPagedMode) {
    var loadedPages = Math.max(1, Math.ceil(totalRecords / pageSize));
    if (!state.recordsPage || state.recordsPage < 1) state.recordsPage = 1;
    if (state.recordsPage > loadedPages) state.recordsPage = loadedPages;
    start = (state.recordsPage - 1) * pageSize;
    pageRecords = pageRecords.slice(start, Math.min(start + pageSize, totalRecords));
  }

  var rows=pageRecords.map(function(rec,relIdx) {
    var idx = start + relIdx;
    var rawT=rec.requested_at||rec.t||rec.RequestedAt||rec.Timestamp, rawProv=rec.provider||rec.Provider||'-', displayProv=formatProvider(rawProv), model=rec.model||rec.Model||rec.alias||rec.Alias||'-', endpoint=rec.endpoint||rec.executor_type||rec.ExecutorType||rec.source||rec.Source||'-', failed=!!(rec.failed||rec.Failed), recordKey='record:'+String(rec.id||rec.request_id||rawT||idx), changes=state.pendingChanges&&state.pendingChanges.records;
    var parsedTime=new Date(rawT), mobileTime=Number.isNaN(parsedTime.getTime())?'—':parsedTime.toLocaleTimeString(uiLocale(),{hour:'2-digit',minute:'2-digit',hour12:false}); // mobileTime.textContent, timeCell.title=formatDateTime(rawT)
    // Compose semantic UI Table cells without HTML string concatenation (legacy: mobileTime.textContent). // mobileTime.textContent, timeCell.title=formatDateTime(rawT)
    var statusCell={badge:{text:failed?t('rec.failed'):t('rec.success'),className:'badge '+(failed?'badge-fail':'badge-success')},tone:changes&&changes[recordKey]||null,label:t('rec.status')};
    var modelMeta=recordModelMeta(rec), brand=providerMark(rawProv);
    return {key:String(rec.id||rec.request_id||rawT||idx),dataIndex:idx,tabIndex:0,onClick:function(e){showRecordDetail(idx,e.currentTarget);},onKeyDown:function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();showRecordDetail(idx,e.currentTarget);}},cells:[
      {time:{full:formatDateTime(rawT),mobile:mobileTime},title:formatDateTime(rawT)},
      {text:displayProv,brand:brand,className:'cell-ellipsis',title:displayProv},
      {text:String(endpoint),className:'cell-ellipsis',title:String(endpoint)},
      {text:String(model),className:'cell-ellipsis',title:modelMeta?String(model)+' · '+modelMeta.text:String(model),meta:modelMeta,mobileProvider:brand?{brand:brand,label:displayProv}:null},
      {text:formatExactNumber(rec.fresh_input != null ? rec.fresh_input : null),className:'num-cell num-input'},
      {text:formatExactNumber(rec.cached),className:'num-cell num-input'},
      {text:formatExactNumber(rec.output != null ? rec.output : null),className:'num-cell num-output'},
      {text:formatExactNumber(rec.total != null ? rec.total : null),className:'num-cell num-total'},
      {text:formatLatency(rec.latency_ms != null ? rec.latency_ms : (rec.latency != null ? rec.latency : rec.Latency)),className:'num-cell'},
      statusCell
    ]};
  });
  if(window.renderDohwiTable)window.renderDohwiTable('recordsTableMount',rows,t('empty.records'));else window.pendingDohwiTableUpdates=(window.pendingDohwiTableUpdates||[]).concat([['recordsTableMount',rows,t('empty.records')]]);
  if(state.pendingChanges&&state.pendingChanges.records){
    for(var pi=0;pi<pageRecords.length;pi++){var prec=pageRecords[pi];
      if(state.pendingChanges.records['record:'+String(prec.id||prec.request_id||prec.requested_at||(start+pi))]){applyPanelPulse(document.getElementById('recordsPanel'));break;}}
  }
  updatePaginationControls();
}

function updatePaginationControls() {
  var loadMoreBar = DOM.loadMoreBar || document.getElementById('loadMoreBar');
  if (!loadMoreBar) return;
  var totalRecords = (state.records && state.records.length) || 0;
  var pageSize = state.pageSize || 20;
  var knownTotal = resolvedRecordsTotal();
  var totalPages;
  if (knownTotal !== null) {
    totalPages = Math.max(1, Math.ceil(knownTotal / pageSize));
  } else {
    var loadedPages = Math.max(1, Math.ceil(totalRecords / pageSize));
    totalPages = state.hasMore ? loadedPages + 1 : loadedPages;
  }
  if (!state.recordsPage || state.recordsPage < 1) state.recordsPage = 1;
  if (state.recordsPage > totalPages) state.recordsPage = totalPages;
  var curPage = state.recordsPage;

  var hideBar = (knownTotal !== null ? knownTotal === 0 : totalRecords === 0) || totalPages <= 1;
  loadMoreBar.classList.toggle('is-hidden', hideBar);

  var firstBtn = document.getElementById('recordsFirstBtn');
  var prevBtn = document.getElementById('recordsPrevBtn');
  var nextBtn = document.getElementById('recordsNextBtn');
  var lastBtn = document.getElementById('recordsLastBtn');
  var pageList = document.getElementById('recordsPageList');
  var compactEl = document.getElementById('recordsPageCompact');

  var showEdge = totalPages > 5;
  var prevDisabled = curPage <= 1;
  var nextDisabled = curPage >= totalPages && !state.hasMore;

  if (firstBtn) {
    firstBtn.classList.toggle('is-hidden', !showEdge);
    if (firstBtn.parentElement) firstBtn.parentElement.classList.toggle('is-hidden', !showEdge);
    firstBtn.disabled = prevDisabled;
    firstBtn.setAttribute('aria-disabled', prevDisabled ? 'true' : 'false');
    firstBtn.title = t('pagination.first');
  }
  if (prevBtn) {
    prevBtn.disabled = prevDisabled;
    prevBtn.setAttribute('aria-disabled', prevDisabled ? 'true' : 'false');
  }
  if (nextBtn) {
    nextBtn.disabled = nextDisabled;
    nextBtn.setAttribute('aria-disabled', nextDisabled ? 'true' : 'false');
  }
  if (lastBtn) {
    var lastLabel = t('pagination.last', { page: totalPages });
    lastBtn.classList.toggle('is-hidden', !showEdge);
    if (lastBtn.parentElement) lastBtn.parentElement.classList.toggle('is-hidden', !showEdge);
    lastBtn.disabled = nextDisabled;
    lastBtn.setAttribute('aria-disabled', nextDisabled ? 'true' : 'false');
    lastBtn.setAttribute('aria-label', lastLabel);
    lastBtn.title = lastLabel;
  }

  if (compactEl) {
    compactEl.replaceChildren();
    var wrap = document.createElement('span');
    wrap.className = 'records-page-compact-text';
    var strong = document.createElement('strong');
    strong.textContent = String(curPage);
    wrap.appendChild(strong);
    wrap.appendChild(document.createTextNode(' / ' + String(totalPages)));
    compactEl.appendChild(wrap);
  }

  if (pageList) {
    pageList.replaceChildren();
    var pagesToShow = computePaginationSlots(curPage, totalPages);
    pagesToShow.forEach(function(pNum) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ui-pagination-link' + (pNum === curPage ? ' active' : '');
      if (pNum === curPage) {
        btn.setAttribute('data-active', 'true');
        btn.setAttribute('aria-current', 'page');
      }
      btn.setAttribute('aria-label', t('pagination.page', { page: pNum }));
      var label = document.createElement('span');
      label.textContent = String(pNum);
      btn.appendChild(label);
      btn.addEventListener('click', function() {
        if (pNum === curPage) return;
        goToRecordsPage(pNum);
      });
      pageList.appendChild(btn);
    });
  }
}

function goToRecordsPage(targetPage, retried) {
  if (!mgmtKey) return;
  var pageSize = state.pageSize || 20;
  var knownTotal = resolvedRecordsTotal();
  if (knownTotal === null) {
    // Fallback when total_count is unavailable (legacy/mock responses).
    var loadedPages = Math.max(1, Math.ceil(((state.records && state.records.length) || 0) / pageSize));
    if (targetPage >= 1 && targetPage <= loadedPages) {
      state.recordsPage = targetPage;
      paintRecords();
    } else if (targetPage === loadedPages + 1 && state.hasMore) {
      loadNextRecordsPage();
    }
    return;
  }
  var totalPages = Math.max(1, Math.ceil(knownTotal / pageSize));
  var clamped = Math.max(1, Math.min(totalPages, targetPage));
  if (clamped === state.recordsPage && state.recordsPagedMode) return;
  if (state.pageAbortCtrl) state.pageAbortCtrl.abort();
  var reqID = ++state.pageRequestID;
  var ctrl = new AbortController();
  state.pageAbortCtrl = ctrl;
  var panel = document.getElementById('recordsPanel');
  if (panel) panel.classList.add('is-page-loading');

  var qs = buildQueryString(true, null);
  var sep = qs.indexOf('?') === -1 ? '?' : '&';
  var url = MGMT_BASE + '/data/records' + qs + sep + 'page=' + encodeURIComponent(String(clamped));
  fetchWithTimeout(url, ctrl.signal).then(function(data) {
    if (reqID !== state.pageRequestID || ctrl.signal.aborted) return;
    state.pageAbortCtrl = null;
    if (panel) panel.classList.remove('is-page-loading');
    var list = Array.isArray(data) ? data : (data && Array.isArray(data.records) ? data.records : []);
    if (data && typeof data.total_count === 'number' && data.total_count >= 0) state.recordsTotal = data.total_count;
    var nextTotalPages = Math.max(1, Math.ceil((resolvedRecordsTotal() || 0) / pageSize));
    if (list.length === 0 && nextTotalPages < clamped && !retried) {
      goToRecordsPage(nextTotalPages, true);
      return;
    }
    state.records = list;
    state.recordsPagedMode = true;
    state.recordsExpanded = clamped > 1;
    state.recordsPage = Math.min(clamped, nextTotalPages);
    state.hasMore = !!(data && data.has_more);
    state.cursor = null;
    clearError();
    paintRecords();
  }).catch(function(err) {
    if (reqID !== state.pageRequestID) return;
    state.pageAbortCtrl = null;
    if (panel) panel.classList.remove('is-page-loading');
    if (err && err.authRequired) { dropKeyAndPrompt(); return; }
    if (err && err.name !== 'AbortError') showError(err.message === 'The user aborted a request.' ? t('err.timeout') : t('err.load', { e: err.message }));
  });
}

function loadNextRecordsPage() {
  if (state.inFlight) return;
  if (!state.hasMore || !state.cursor) return;
  var totalRecords = (state.records && state.records.length) || 0;
  var pageSize = state.pageSize || 20;
  var loadedPages = Math.max(1, Math.ceil(totalRecords / pageSize));
  state.targetRecordsPage = loadedPages + 1;
  loadData(true);
}

function loadMoreRecords() {
  if (state.inFlight) return;
  if (state.snapshotFilterKey !== snapshotFilterKey()) { loadData(false, true); return; }
  if (!state.hasMore || !state.cursor) return;
  var totalRecords = (state.records && state.records.length) || 0;
  var pageSize = state.pageSize || 20;
  var loadedPages = Math.max(1, Math.ceil(totalRecords / pageSize));
  state.targetRecordsPage = loadedPages + 1;
  loadData(true);
}
// Record detail modal: focus-safe dialog/sheet with reversible body scroll lock.
function detailRow(key, value, className, sub) { var row=document.createElement('div'), keyEl=document.createElement('div'), valueEl=document.createElement('div');row.className='detail-row';keyEl.className='detail-key';keyEl.textContent=key;valueEl.className='detail-val'+(className?' '+className:'');valueEl.textContent=value;if(sub){var subEl=document.createElement('small');subEl.className='detail-val-sub';subEl.textContent=sub;valueEl.appendChild(subEl);}row.appendChild(keyEl);row.appendChild(valueEl);return row; }
function providerDetailRow(raw, label) {
  var row = detailRow(t('lbl.provider'), label + (String(raw).toLowerCase() === label.toLowerCase() ? '' : ' (' + raw + ')'));
  var brand = providerMark(raw);
  if (brand) {
    var mark = document.createElement('span');
    mark.className = 'brand-mark';
    mark.setAttribute('aria-hidden', 'true');
    mark.setAttribute('data-brand', brand);
    var value = row.lastElementChild;
    value.insertBefore(mark, value.firstChild);
  }
  return row;
}
function detailSection(title, rows, extraClass) { var section=document.createElement('section'), heading=document.createElement('div');section.className='detail-section'+(extraClass?' '+extraClass:'');heading.className='detail-section-title';heading.textContent=title;section.appendChild(heading);rows.forEach(function(row){section.appendChild(row);});return section; }
function lockBodyScroll() { if (state.dialogScrollLock) return; state.dialogScrollLock={overflow:document.body.style.overflow,paddingRight:document.body.style.paddingRight}; var gutter=typeof getComputedStyle==='function'?getComputedStyle(document.documentElement).scrollbarGutter:'';var width=gutter&&gutter.indexOf('stable')!==-1?0:window.innerWidth-document.documentElement.clientWidth; document.body.style.overflow='hidden'; if(width>0)document.body.style.paddingRight=width+'px'; }
function unlockBodyScroll() { if(!state.dialogScrollLock)return; document.body.style.overflow=state.dialogScrollLock.overflow;document.body.style.paddingRight=state.dialogScrollLock.paddingRight;state.dialogScrollLock=null; }
function detailThinkingRow(rec) {
  var th = recordThinking(rec), effort = (rec.reasoning_effort != null ? String(rec.reasoning_effort) : '').trim();
  var text = th.active ? (th.effort || t('dlg.thinkingOn')) : (effort ? t('dlg.thinkingOff') : '-');
  return detailRow(t('dlg.thinking'), text);
}
function detailTierRow(rec) {
  var tier = recordTier(rec);
  var text = tier.actual ? tierLabel(tier.actual) : '-';
  var sub = tier.requested && tier.requested !== tier.actual ? t('dlg.tierRequested', {tier: tierLabel(tier.requested)}) : '';
  return detailRow(t('dlg.serviceTier'), text, '', sub);
}
function normalizeFileToken(v) {
  return String(v || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}
function fileNameIncludesIdentity(fileName, identity) {
  var fn = String(fileName || '').trim().toLowerCase();
  var id = String(identity || '').trim().toLowerCase();
  if (!fn || !id) return false;
  if (fn.indexOf(id) >= 0) return true;
  var normFn = normalizeFileToken(fn.replace(/\.json$/i, ''));
  var normId = normalizeFileToken(id);
  return !!(normId && normId.length >= 3 && normFn.indexOf(normId) >= 0);
}
function formatAuthTypeLabel(rawType) {
  var norm = String(rawType || '').trim().toLowerCase();
  if (!norm) return '';
  if (norm === 'oauth') return t('dlg.authTypeOAuth');
  if (norm === 'api_key' || norm === 'apikey' || norm === 'api-key') return t('dlg.authTypeApiKey');
  return String(rawType).trim();
}
function detailRoutingSection(rec) {
  var authIndex = normalizeAuthIndex(rec.auth_index != null ? rec.auth_index : rec.AuthIndex);
  var rawAuthType = String(rec.auth_type != null ? rec.auth_type : (rec.AuthType != null ? rec.AuthType : '')).trim();
  var meta = authIndex ? state.authFilesByIndex[authIndex] : null;
  var loading = !!(authIndex && !meta && state.authFilesInFlight);
  var fetchFailed = !!(authIndex && !meta && !loading && !state.authFilesLoadedAt && state.authFilesFailedAt);
  if (!authIndex && !rawAuthType) {
    return detailSection(t('dlg.routing'), [detailRow(t('dlg.authFile'), t('dlg.authUnavailable'), 'detail-val-muted')], 'detail-section-full');
  }
  var rows = [];
  var email = meta ? (meta.email || '') : '';
  var account = meta && !isApiKeyAuthKind(rawAuthType) && !isApiKeyAuthKind(meta.accountType) ? (meta.account || '') : '';

  var hasFileRow = false;
  if (meta) {
    if (meta.name) {
      var fileSubParts = [];
      if (meta.runtimeOnly) fileSubParts.push(t('dlg.authRuntimeOnly'));
      if (meta.disabled) fileSubParts.push(t('dlg.authDisabled'));
      rows.push(detailRow(t('dlg.authFile'), meta.name, 'detail-val-mono', fileSubParts.join(' · ')));
      hasFileRow = true;
    } else if (meta.runtimeOnly) {
      rows.push(detailRow(t('dlg.authFile'), t('dlg.authRuntimeOnly'), 'detail-val-muted', meta.disabled ? t('dlg.authDisabled') : ''));
      hasFileRow = true;
    } else if (!email && !account) {
      rows.push(detailRow(t('dlg.authFile'), '-', '', meta.disabled ? t('dlg.authDisabled') : ''));
      hasFileRow = true;
    }

    // Show Account row only when it adds info not already embedded in the auth filename.
    var showEmail = !!(email && !fileNameIncludesIdentity(meta.name, email));
    var showAccount = !!(account && (!email || account.toLowerCase() !== email.toLowerCase()) && !fileNameIncludesIdentity(meta.name, account));
    if (showEmail || showAccount) {
      var accVal = showEmail ? email : account;
      var accSubParts = [];
      if (showEmail && showAccount) accSubParts.push(account);
      if (!hasFileRow && meta.disabled) accSubParts.push(t('dlg.authDisabled'));
      rows.push(detailRow(t('dlg.account'), accVal, '', accSubParts.join(' · ')));
    }
  } else if (loading) {
    rows.push(detailRow(t('dlg.authFile'), t('dlg.authLoading'), 'detail-val-muted'));
  } else if (fetchFailed) {
    rows.push(detailRow(t('dlg.authFile'), t('dlg.authFetchFailed'), 'detail-val-muted'));
  } else if (authIndex) {
    rows.push(detailRow(t('dlg.authFile'), t('dlg.authUnmatched'), 'detail-val-muted'));
  }

  if (meta && meta.label) {
    var normLabel = meta.label.toLowerCase();
    var dupLabel = (meta.provider && normLabel === meta.provider.toLowerCase()) ||
      (meta.name && normLabel === meta.name.toLowerCase()) ||
      (email && normLabel === email.toLowerCase()) ||
      (account && normLabel === account.toLowerCase());
    if (!dupLabel) rows.push(detailRow(t('dlg.authLabel'), meta.label));
  }

  var authTypeText = formatAuthTypeLabel(rawAuthType);
  var authTypeSub = '';
  if (meta && meta.accountType) {
    var metaTypeLabel = formatAuthTypeLabel(meta.accountType);
    if (!authTypeText) {
      authTypeText = metaTypeLabel;
    } else if (metaTypeLabel.toLowerCase() !== authTypeText.toLowerCase() && meta.accountType.toLowerCase() !== rawAuthType.toLowerCase()) {
      authTypeSub = meta.accountType;
    }
  }
  rows.push(detailRow(t('dlg.authType'), authTypeText || '-', '', authTypeSub));

  if (authIndex) {
    rows.push(detailRow(t('dlg.authIndex'), authIndex, 'detail-val-mono'));
  }
  return detailSection(t('dlg.routing'), rows, 'detail-section-full');
}
function renderRecordDetailBody(rec) {
  var body = DOM.dialogBody || document.getElementById('dialogBody');
  if (!body || !rec) return;
  var prevScrollTop = body.scrollTop || 0;
  var rawT=rec.requested_at||rec.t||rec.RequestedAt||rec.Timestamp,rawProv=rec.provider||rec.Provider||'-',displayProv=formatProvider(rawProv),model=rec.model||rec.Model||'-',alias=rec.alias||rec.Alias||'-',endpoint=rec.endpoint||rec.executor_type||rec.ExecutorType||rec.source||rec.Source||'-',failed=!!(rec.failed||rec.Failed),latency=formatLatency(rec.latency_ms != null?rec.latency_ms:(rec.latency != null?rec.latency:rec.Latency)),ttft=formatLatency(rec.ttft_ms != null?rec.ttft_ms:(rec.ttft != null?rec.ttft:rec.TTFT));
  body.replaceChildren();
  var grid=document.createElement('div');
  grid.className='detail-grid';
  var basic = detailSection(t('dlg.basic'),[detailRow(t('dlg.time'),formatDateTime(rawT),'detail-val-time',String(rawT||'-')),detailRow(t('dlg.status'),failed?t('rec.failed'):t('rec.success')),detailRow(t('dlg.failureStatus'),String(rec.failure_status||'-')),providerDetailRow(rawProv,displayProv),detailRow(t('lbl.model'),String(model)),detailRow(t('dlg.alias'),String(alias)),detailThinkingRow(rec),detailTierRow(rec),detailRow(t('dlg.endpointSource'),String(endpoint))]);
  if (rec.client_key_tag) basic.appendChild(detailRow(t('dlg.clientKey'), rec.client_key_tag, 'detail-val-mono'));
  grid.appendChild(basic);
  grid.appendChild(detailSection(t('dlg.tokens'),[detailRow(t('dlg.total'),formatExactNumber(rec.total != null?rec.total:null)),detailRow(t('dlg.input'),formatExactNumber(rec.input != null?rec.input:null),'num-input'),detailRow(t('dlg.fresh'),formatExactNumber(rec.fresh_input != null?rec.fresh_input:null),'num-input'),detailRow(t('dlg.output'),formatExactNumber(rec.output != null?rec.output:null),'num-output'),detailRow(t('dlg.reasoning'),formatExactNumber(rec.reasoning != null?rec.reasoning:0)),detailRow(t('dlg.cached'),formatExactNumber(rec.cached != null?rec.cached:0)),detailRow(t('dlg.latency'),latency),detailRow(t('dlg.ttft'),ttft)]));
  grid.appendChild(detailRoutingSection(rec));
  body.appendChild(grid);
  if (prevScrollTop > 0) body.scrollTop = prevScrollTop;
}
function refreshOpenRecordDetail() {
  var overlay = DOM.detailOverlay || document.getElementById('detailOverlay');
  if (!overlay || !overlay.classList || !overlay.classList.contains('open')) return;
  var rec = state.openRecord || (state.openRecordIdx != null ? state.records[state.openRecordIdx] : null);
  if (rec) renderRecordDetailBody(rec);
}
function showRecordDetail(idx, opener) {
  var rec=state.records[idx];if(!rec)return;state.openRecordIdx=idx;state.openRecord=rec;var dialog=DOM.recordDialog||document.getElementById('recordDialog'),overlay=DOM.detailOverlay||document.getElementById('detailOverlay'),body=DOM.dialogBody||document.getElementById('dialogBody');
  if(!dialog||!overlay||!body)return;state.drawerOpener=opener||document.activeElement;
  var authIndex = normalizeAuthIndex(rec.auth_index != null ? rec.auth_index : rec.AuthIndex);
  if (authIndex) ensureAuthFiles(false);
  body.scrollTop = 0;
  renderRecordDetailBody(rec);
  lockBodyScroll();overlay.classList.add('open');overlay.setAttribute('aria-hidden','false');dialog.setAttribute('aria-hidden','false');var close=DOM.recordDialogClose||dialog.querySelector('.dialog-close');if(close)close.focus();
}
function closeDrawer() { var dialog=DOM.recordDialog||document.getElementById('recordDialog'),overlay=DOM.detailOverlay||document.getElementById('detailOverlay');var wasOpen=!!(overlay&&overlay.classList.contains('open'));if(dialog)dialog.setAttribute('aria-hidden','true');if(overlay){overlay.classList.remove('open');overlay.setAttribute('aria-hidden','true');}unlockBodyScroll();var opener=state.drawerOpener;state.drawerOpener=null;state.openRecordIdx=null;state.openRecord=null;if(wasOpen&&opener&&document.contains(opener))opener.focus(); }
function trapDrawerFocus(e) { var dialog=DOM.recordDialog||document.getElementById('recordDialog'),overlay=DOM.detailOverlay||document.getElementById('detailOverlay');if(e.key!=='Tab'||!dialog||!overlay||!overlay.classList.contains('open'))return;var items=dialog.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])');if(!items.length){e.preventDefault();return;}var first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();} }

// Visibility change handler: pause on hidden, immediate refresh + resume on visible
document.addEventListener('visibilitychange', function() {
  if (document.hidden) {
    // Cancel pending poll timer; will refresh on visible.
    if (state.pollTimer) { clearTimeout(state.pollTimer); state.pollTimer = null; }
  } else {
    // Refresh immediately on becoming visible when on page 1.
    var toMs = state.toRFC3339 ? new Date(state.toRFC3339).getTime() : 0;
    var historical = toMs && toMs < Date.now() - 60000;
    var fresh = state.lastFetchOk && Date.now() - state.lastFetchOk < 10000;
    if (state.hasLoadedData && (historical || fresh)) { if (!historical) scheduleNextPoll(computeAdaptivePollMs(state.records, state.currentPreset)); return; }
    if (!state.inFlight && state.recordsPage === 1) loadData(false);
  }
});

// Window unload cleanup
window.addEventListener('beforeunload', function() {
  if (state.pollTimer) { clearTimeout(state.pollTimer); state.pollTimer = null; }
  if (state.abortCtrl) {
    state.abortCtrl.abort();
    state.abortCtrl = null;
  }
  if (state.pageAbortCtrl) {
    state.pageAbortCtrl.abort();
    state.pageAbortCtrl = null;
  }
  if (state.authFilesAbortCtrl) {
    state.authFilesAbortCtrl.abort();
    state.authFilesAbortCtrl = null;
  }
});

function initDashboard() {
  // Cache frequently accessed DOM refs once (reused every refresh)
  DOM.errorBox = document.getElementById('errorBox');
  DOM.errorMessage = document.getElementById('errorMessage');
  DOM.retryLoadBtn = document.getElementById('retryLoadBtn');
  DOM.dashboardContent = document.getElementById('dashboardContent');
  DOM.usageSkeleton = document.getElementById('usageSkeleton');
  DOM.usageDataContent = document.getElementById('usageDataContent');
  DOM.usageMainContent = document.getElementById('usageMainContent');
  DOM.activeFilterBadge = document.getElementById('activeFilterBadge');
  DOM.activeFilterText = document.getElementById('activeFilterText');
  DOM.customDateWrap = document.getElementById('customDateWrap');
  DOM.filterFromDate = document.getElementById('filterFromDate'); DOM.filterToDate = document.getElementById('filterToDate');
  DOM.filterApiKey = document.getElementById('filterApiKey');
  DOM.filterProvider = document.getElementById('filterProvider'); DOM.filterEndpoint = document.getElementById('filterEndpoint'); DOM.filterModel = document.getElementById('filterModel'); DOM.filterStatus = document.getElementById('filterStatus');
  DOM.kpiTotalCount = document.getElementById('kpiTotalCount');
  DOM.kpiSubFail = document.getElementById('kpiSubFail');
  DOM.kpiFailureRate = document.getElementById('kpiFailureRate');
  DOM.kpiSubReq = document.getElementById('kpiSubReq');
  DOM.kpiTotalTokens = document.getElementById('kpiTotalTokens');
  DOM.kpiSubTokens = document.getElementById('kpiSubTokens');
  DOM.kpiInputTokens = document.getElementById('kpiInputTokens');
  DOM.kpiFreshInputTokens = document.getElementById('kpiFreshInputTokens');
  DOM.kpiCachedTokens = document.getElementById('kpiCachedTokens');
  DOM.kpiOutputTokens = document.getElementById('kpiOutputTokens');
  DOM.kpiReasoningTokens = document.getElementById('kpiReasoningTokens');
  DOM.kpiActiveEntities = document.getElementById('kpiActiveEntities');
  DOM.kpiSubEntities = document.getElementById('kpiSubEntities');
  DOM.chartCard = document.getElementById('chartCard');
  DOM.chartArea = document.getElementById('chartArea');
  DOM.dailyChartTooltip = document.getElementById('dailyChartTooltip');
  DOM.dailyChartSummary = document.getElementById('dailyChartSummary');
  DOM.breakdownSection = document.getElementById('breakdownSection');
  DOM.recordsBody = document.getElementById('recordsBody');
  DOM.recordsCountBadge = document.getElementById('recordsCountBadge');
  DOM.loadMoreBar = document.getElementById('loadMoreBar');
  DOM.recordDialog = document.getElementById('recordDialog'); DOM.detailOverlay = document.getElementById('detailOverlay'); DOM.dialogBody = document.getElementById('dialogBody'); DOM.recordDialogClose = document.getElementById('recordDialogClose');
  var headerRefresh = document.getElementById('refreshBtn');
  if (headerRefresh) headerRefresh.addEventListener('click', function() { if (state.inFlight) return; state.recordsExpanded = false; loadData(false, true); });
  if (DOM.retryLoadBtn) DOM.retryLoadBtn.addEventListener('click', function() { state.recordsExpanded = false; loadData(false, true); });
  if (DOM.recordDialogClose) DOM.recordDialogClose.addEventListener('click', closeDrawer);
  if (DOM.detailOverlay) DOM.detailOverlay.addEventListener('click', function(e) { if (e.target === DOM.detailOverlay) closeDrawer(); });

  closeDrawer();
  var bounds = computePresetDates('today');
  if (bounds) {
    state.fromRFC3339 = bounds.from;
    state.toRFC3339 = bounds.to;
  }
  syncPeriodInputs();
  updateActiveFilterBadge();
  loadData(false);
}

function bindDashboardEvents() {
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', scheduleDailyChartRedraw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleDailyChartRedraw);
  var chartCard = document.getElementById('chartCard');
  if (chartCard) {
    if (typeof ResizeObserver !== 'undefined') {
      var lastChartWidth = chartCard.clientWidth;
      var chartResizeObserver = new ResizeObserver(function() {
        var width = chartCard.clientWidth;
        if (width !== lastChartWidth) { lastChartWidth = width; scheduleDailyChartRedraw(); }
      });
      chartResizeObserver.observe(chartCard);
    }
  }
  // Fallback buttons are used only if the exported React components did not mount.
  var pBtns = window.renderDashboardPresets ? [] : document.querySelectorAll('#presetGroup .preset-btn');
  pBtns.forEach(function(btn, index) {
    btn.addEventListener('click', function() {
      setPreset(btn.getAttribute('data-preset'));
    });
    // Radix RadioGroup keyboard model: arrows move focus and selection, Home/End jump.
    btn.addEventListener('keydown', function(e) {
      var list = Array.prototype.slice.call(pBtns), at = list.indexOf(btn), next = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (at + 1) % list.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (at + list.length - 1) % list.length;
      else if (e.key === 'Home') next = 0; else if (e.key === 'End') next = list.length - 1;
      if (next < 0) return;
      e.preventDefault(); list[next].focus(); setPreset(list[next].getAttribute('data-preset'));
    });
  });

  // Escape and outside tap close transient overlays.
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') { closeDrawer(); closeDailyChartTooltip(); } trapDrawerFocus(e);
  });
  document.addEventListener('pointerdown', function(e) {
    var area = DOM.chartArea || document.getElementById('chartArea');
    if (!area || !area.contains(e.target)) closeDailyChartTooltip();
  });

  // No inline on*= handlers: the CSP hashes the inline scripts and forbids anything else.
  document.querySelectorAll('.tab-btn').forEach(function(tab) { tab.addEventListener('click', function() { switchTab(tab.getAttribute('aria-controls'), tab); }); });
  ['apiKeyPrev', 'apiKeyNext'].forEach(function(id, i) {
    document.getElementById(id).addEventListener('click', function() {
      state.apiKeyPage += i ? 1 : -1;
      renderAPIKeyBreakdown();
      document.querySelector('#apiKeyAggTableMount .usage-table-scroll').scrollTop = 0;
    });
  });
  var loadMoreBtn = document.getElementById('loadMoreBtn');
  if (loadMoreBtn) loadMoreBtn.addEventListener('click', loadMoreRecords);
  document.querySelectorAll('.tab-btn').forEach(function(tab) { tab.addEventListener('keydown', function(e) { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return; e.preventDefault(); var tabs=Array.prototype.slice.call(document.querySelectorAll('.tab-btn')), index=tabs.indexOf(tab); if(e.key==='ArrowLeft')index=(index+tabs.length-1)%tabs.length; else if(e.key==='ArrowRight')index=(index+1)%tabs.length; else if(e.key==='Home')index=0; else index=tabs.length-1; switchTab(tabs[index].getAttribute('aria-controls'),tabs[index]); }); });
  var filterForm = document.getElementById('filterForm');
  if (filterForm) filterForm.addEventListener('submit', function(e) { e.preventDefault(); applyFilters(); });
  var resetFiltersBtn = document.getElementById('resetFiltersBtn');
  if (resetFiltersBtn) resetFiltersBtn.addEventListener('click', resetFilters);

  [DOM.filterProvider || document.getElementById('filterProvider'), DOM.filterEndpoint || document.getElementById('filterEndpoint'), DOM.filterModel || document.getElementById('filterModel'), DOM.filterApiKey || document.getElementById('filterApiKey'), DOM.filterStatus || document.getElementById('filterStatus')].forEach(function(field) {
    if (field) {
      updateSelectTitle(field);
      field.addEventListener('change', function() { updateSelectTitle(field); });
      field.addEventListener('change', applyFilters);
    }
  });

  function applyCustomDatesWhenReady() {
    if (state.currentPreset !== 'custom') return;
    var from = DOM.filterFromDate || document.getElementById('filterFromDate');
    var to = DOM.filterToDate || document.getElementById('filterToDate');
    if (!from.value || !to.value || from.value > to.value) {
      // Editing one endpoint is an unfinished draft, not an error to interrupt.
      setFilterValidation('');
      return;
    }
    applyFilters();
  }
  [DOM.filterFromDate || document.getElementById('filterFromDate'), DOM.filterToDate || document.getElementById('filterToDate')].forEach(function(field) {
    if (!field) return;
    field.addEventListener('change', applyCustomDatesWhenReady);
    field.addEventListener('keydown', function(e) { if (e.key === 'Enter') { e.preventDefault(); applyFilters(); } });
  });

  var firstBtn = document.getElementById('recordsFirstBtn');
  if (firstBtn) {
    firstBtn.addEventListener('click', function() {
      if (state.recordsPage > 1) goToRecordsPage(1);
    });
  }
  var prevBtn = document.getElementById('recordsPrevBtn');
  if (prevBtn) {
    prevBtn.addEventListener('click', function() {
      if (state.recordsPage > 1) goToRecordsPage(state.recordsPage - 1);
    });
  }
  var nextBtn = document.getElementById('recordsNextBtn');
  if (nextBtn) {
    nextBtn.addEventListener('click', function() {
      goToRecordsPage(state.recordsPage + 1);
    });
  }
  var lastBtn = document.getElementById('recordsLastBtn');
  if (lastBtn) {
    lastBtn.addEventListener('click', function() {
      var knownTotal = resolvedRecordsTotal();
      if (knownTotal === null) return;
      var totalPages = Math.max(1, Math.ceil(knownTotal / (state.pageSize || 20)));
      if (state.recordsPage < totalPages) goToRecordsPage(totalPages);
    });
  }
}
// The static DOM is already present: bind interactions before starting requests too.
initThemeControls();
initLanguageControls();
bindDashboardEvents();
initAuthGate();
// Start API requests before parsing/mounting the embedded React bundle. The DOM above is
// already present; waiting for DOMContentLoaded would serialize network behind that work.
initDashboard();
