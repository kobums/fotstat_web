// Typed endpoint functions grouped by domain.
// List calls unwrap to T[]; single calls to T; mutations return CodeResponse.
// Mutation bodies are typed by an exported `XxxInput` interface per domain;
// updates take `XxxInput & { id: number }`.

import { api, ApiError } from "./client";
import type {
  Attendance,
  AuthResponse,
  CodeResponse,
  Inbody,
  Injury,
  ItemResponse,
  ItemsResponse,
  Match,
  MatchRecord,
  Player,
  PlayerStatsResult,
  Quarter,
  Team,
  Training,
} from "./types";

function items<T>(res: ItemsResponse<T>): T[] {
  return res.items ?? [];
}

// ---- Auth ----

export const authApi = {
  loginEmail: (email: string, password: string) =>
    // 자격증명은 본문으로만 보낸다 (GET 쿼리스트링은 URL·로그에 남음)
    api.post<AuthResponse>("/jwt", { email, password }),
  // 가입은 계정만 만들고 토큰을 주지 않는다({ code, id }). 세션은 이어서 loginEmail 로 받는다.
  register: (email: string, password: string, name: string) =>
    api.post<CodeResponse>("/user", { email, password, name }),
  guest: () => api.post<AuthResponse>("/guest", {}),
  apple: (identityToken: string, authorizationCode?: string, name?: string) =>
    api.post<AuthResponse>("/apple-auth", {
      identityToken,
      authorizationCode,
      name,
    }),
  upgrade: (email: string, password: string, name: string) =>
    api.post<AuthResponse>("/account/upgrade", { email, password, name }),
  deleteAccount: () => api.del<CodeResponse>("/account"),
  /** 서버의 refresh 토큰 폐기 (POST /logout — iOS Endpoint.logout과 동일). */
  logout: () => api.post<CodeResponse>("/logout"),
};

// ---- Team ----

export interface TeamInput {
  user: number;
  name: string;
  /** 쿼터 기본 시간(분). 생성 시 0/미지정이면 보내지 않아 서버 기본값을 쓴다. */
  duration?: number;
}

export const teamApi = {
  list: (userId: number, signal?: AbortSignal) =>
    api
      .get<ItemsResponse<Team>>("/team", { user: userId }, signal)
      .then(items),
  read: (id: number, signal?: AbortSignal) =>
    api.get<ItemResponse<Team>>(`/team/${id}`, undefined, signal).then((r) => r.item),
  create: ({ duration, ...team }: TeamInput) =>
    api.post<CodeResponse>("/team", { ...team, ...(duration ? { duration } : {}) }),
  update: (team: TeamInput & { id: number }) =>
    api.put<CodeResponse>("/team", team),
  remove: (id: number) => api.del<CodeResponse>("/team", { id }),
};

// ---- Player ----

export interface PlayerInput {
  team: number;
  name: string;
  number: number;
  /** "YYYY-MM-DD" or "" when unset. */
  birthdate?: string;
  position: string;
}

export const playerApi = {
  list: (teamId: number, signal?: AbortSignal) =>
    api
      .get<ItemsResponse<Player>>("/player", { team: teamId }, signal)
      .then(items),
  create: (input: PlayerInput) => api.post<CodeResponse>("/player", input),
  update: (player: PlayerInput & { id: number }) =>
    api.put<CodeResponse>("/player", player),
  remove: (id: number) => api.del<CodeResponse>("/player", { id }),
  /**
   * 선수 상세 통계 — 요약·스쿼드 집계·경기별 기록·부상 이력·훈련 참석을 한 번에.
   * start/end 는 "YYYY-MM-DD"(inclusive), 비우면 전체 기간. 서버가 집계하므로
   * 경기→쿼터→기록 fan-out(useTeamStats)이 필요 없다.
   */
  stats: (playerId: number, start?: string, end?: string, signal?: AbortSignal) =>
    api
      .get<ItemResponse<PlayerStatsResult>>(
        `/player/${playerId}/stats`,
        { start: start || undefined, end: end || undefined },
        signal,
      )
      .then((res) => {
        // 정상 응답엔 항상 item 이 있고 오류 envelope 은 client 가 먼저 던지므로
        // 방어 코드지만, 앱 전역 에러 타입(ApiError)으로 던져 notifyError 가 메시지를 꺼낼 수 있게 한다.
        if (!res.item) throw new ApiError(res.message || "선수 통계를 불러오지 못했습니다.", 200, res.code);
        return res.item;
      }),
};

// ---- Match ----

export interface MatchInput {
  team: number;
  awayname: string;
  /** "YYYY-MM-DD HH:mm:ss" */
  matchdate: string;
}

export interface MatchListParams {
  startmatchdate?: string;
  endmatchdate?: string;
  orderby?: string;
  page?: number;
  pagesize?: number;
}

export const matchApi = {
  list: (teamId: number, params: MatchListParams = {}, signal?: AbortSignal) =>
    api
      .get<ItemsResponse<Match>>(
        "/match",
        { team: teamId, ...params },
        signal,
      )
      .then((res) => ({ matches: res.items ?? [], total: res.total })),
  read: (id: number, signal?: AbortSignal) =>
    api
      .get<ItemResponse<Match>>(`/match/${id}`, undefined, signal)
      .then((r) => r.item),
  create: (input: MatchInput) => api.post<CodeResponse>("/match", input),
  update: (match: MatchInput & { id: number }) =>
    api.put<CodeResponse>("/match", match),
  remove: (id: number) => api.del<CodeResponse>("/match", { id }),
};

// ---- Quarter ----

export interface QuarterInput {
  match: number;
  number: number;
  /** 쿼터 시간(분). */
  duration: number;
}

export const quarterApi = {
  list: (matchId: number, signal?: AbortSignal) =>
    api
      .get<ItemsResponse<Quarter>>("/quarter", { match: matchId }, signal)
      .then(items),
  create: (input: QuarterInput) => api.post<CodeResponse>("/quarter", input),
  updateAwaygoals: (id: number, awaygoals: number) =>
    api.put<CodeResponse>("/quarter/awaygoals", { id, awaygoals }),
  remove: (id: number) => api.del<CodeResponse>("/quarter", { id }),
};

// ---- Record ----

/** 선수 한 명의 쿼터 기록 수치 — 생성·수치 수정이 공유한다. */
export interface RecordStats {
  min: number;
  goal: number;
  assist: number;
  yellowcard: number;
  redcard: number;
}

export interface RecordInput extends RecordStats {
  quarter: number;
  player: number;
}

export const recordApi = {
  list: (quarterId: number, signal?: AbortSignal) =>
    api
      .get<ItemsResponse<MatchRecord>>("/record", { quarter: quarterId }, signal)
      .then(items),
  create: (input: RecordInput) => api.post<CodeResponse>("/record", input),
  /** 수치만 갱신 — 쿼터·선수는 바꾸지 않는다. */
  updateStats: (input: RecordStats & { id: number }) =>
    api.put<CodeResponse>("/record/stats", input),
  remove: (id: number) => api.del<CodeResponse>("/record", { id }),
};

// ---- Injury ----

export interface InjuryInput {
  player: number;
  /** Injury type/area; "" when unset. */
  type: string;
  /** "YYYY-MM-DD" */
  startdate: string;
  /** "YYYY-MM-DD" or "" while still injured. */
  returndate: string;
  memo: string;
}

export const injuryApi = {
  /** All injuries for a team (active + past). returndate "" = still injured. */
  list: (teamId: number, signal?: AbortSignal) =>
    api
      .get<ItemsResponse<Injury>>("/injury", { team: teamId }, signal)
      .then(items),
  create: (input: InjuryInput) => api.post<CodeResponse>("/injury", input),
  update: (injury: InjuryInput & { id: number }) =>
    api.put<CodeResponse>("/injury", injury),
  remove: (id: number) => api.del<CodeResponse>("/injury", { id }),
};

// ---- Inbody ----

/** 측정치는 0 = 미측정(서버가 NULL 저장). testdate만 필수. */
export interface InbodyInput {
  player: number;
  /** "YYYY-MM-DD" */
  testdate: string;
  height: number;
  weight: number;
  muscle: number;
  fat: number;
  rightleg: number;
  leftleg: number;
  score: number;
}

export const inbodyApi = {
  /** 팀 전체 측정 이력 — 선수별 그룹핑·최신값은 클라이언트에서 계산한다. */
  list: (teamId: number, signal?: AbortSignal) =>
    api
      .get<ItemsResponse<Inbody>>("/inbody", { team: teamId }, signal)
      .then(items),
  /** (player, testdate)는 UNIQUE — 같은 검사일 재저장은 upsert로 값만 갱신된다. */
  create: (input: InbodyInput) => api.post<CodeResponse>("/inbody", input),
  update: (inbody: InbodyInput & { id: number }) =>
    api.put<CodeResponse>("/inbody", inbody),
  remove: (id: number) => api.del<CodeResponse>("/inbody", { id }),
  /** 시트 일괄 입력 — 행 단위 upsert. */
  createBatch: (inputs: InbodyInput[]) =>
    api.post<CodeResponse>("/inbody/batch", inputs),
};

// ---- Training ----

export interface TrainingInput {
  team: number;
  /** "YYYY-MM-DD HH:mm:ss" */
  trainingdate: string;
}

export const trainingApi = {
  list: (teamId: number, signal?: AbortSignal) =>
    api
      .get<ItemsResponse<Training>>("/training", { team: teamId }, signal)
      .then(items),
  create: (input: TrainingInput) => api.post<CodeResponse>("/training", input),
  update: (training: TrainingInput & { id: number }) =>
    api.put<CodeResponse>("/training", training),
  remove: (id: number) => api.del<CodeResponse>("/training", { id }),
};

// ---- Attendance ----

export interface AttendanceInput {
  training: number;
  player: number;
  /** 선수별 훈련 시간(분). */
  min: number;
}

export const attendanceApi = {
  /** 팀 전체 참석 — 세션별 그룹핑·선수별 집계는 클라이언트에서 한다. */
  listByTeam: (teamId: number, signal?: AbortSignal) =>
    api
      .get<ItemsResponse<Attendance>>("/attendance", { team: teamId }, signal)
      .then(items),
  /** (training, player)는 UNIQUE — 서버가 upsert 하므로 재전송 시 min만 갱신된다. */
  createBatch: (inputs: AttendanceInput[]) =>
    api.post<CodeResponse>("/attendance/batch", inputs),
  removeBatch: (ids: number[]) =>
    api.del<CodeResponse>(
      "/attendance/batch",
      ids.map((id) => ({ id })),
    ),
};

// ---- Report ----

export const reportApi = {
  /**
   * 경기기록표 xlsx 를 백엔드에서 생성해 Blob 으로 받는다.
   * 집계·서식은 서버가 담당하므로 웹·iOS 가 동일한 파일을 얻는다.
   * start/end 는 "YYYY-MM-DD"(inclusive), 비우면 전체 기간.
   */
  matchRecord: (teamId: number, start?: string, end?: string) =>
    api.getBlob("/report/matchrecord", {
      team: teamId,
      start: start || undefined,
      end: end || undefined,
    }),
};
