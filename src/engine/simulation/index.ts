import { quantileSorted } from 'simple-statistics';
import { checkAfterTrial, checkBeforeTrial, computePayout } from '../balance/index';
import { createModelForSelection } from '../core/registry';
import type {
  ExperimentConfig,
  GameModel,
  MinorUnits,
  MultiplierX100,
  PopulationSummary,
  RtpTimelinePoint,
  RunSummary,
  StopReason,
  TimelinePoint,
  TrialDetail,
  TrialResult,
} from '../core/types';
import { createRng } from '../rng/index';

export function buildLinearSchedule(totalTrials: number, maxPoints: number): number[] {
  if (totalTrials <= 0 || maxPoints <= 0) {
    return [];
  }
  const schedule: number[] = [];
  let prev = 0;
  for (let k = 1; k <= maxPoints; k += 1) {
    const trial = Math.ceil((k * totalTrials) / maxPoints);
    if (trial > prev && trial <= totalTrials) {
      schedule.push(trial);
      prev = trial;
    }
  }
  return schedule;
}

export function buildLogSchedule(totalTrials: number, maxPoints = 200): number[] {
  if (totalTrials <= 0 || maxPoints <= 0) {
    return [];
  }
  if (maxPoints === 1) {
    return [totalTrials];
  }
  const schedule: number[] = [];
  let prev = 0;
  const denom = maxPoints - 1;
  for (let k = 0; k < maxPoints; k += 1) {
    const trial = Math.round(totalTrials ** (k / denom));
    if (trial > prev && trial <= totalTrials) {
      schedule.push(trial);
      prev = trial;
    }
  }
  return schedule;
}

export interface BatchRunnerOptions {
  model?: GameModel<string, TrialDetail>;
  declaredMultipliers?: Record<string, MultiplierX100>;
  trackAuditCounts?: boolean;
  streamIndex?: number;
  recordTimelines?: boolean;
}

export interface BatchStepResult {
  done: boolean;
  trialsRun: number;
  totalTrials: number;
}

export interface BatchRunner {
  step(chunkSize: number): BatchStepResult;
  isDone(): boolean;
  getTrialsRun(): number;
  getSummary(): RunSummary;
  getAuditCounts(): Record<string, number>;
}

export function createBatchRunner(
  config: ExperimentConfig,
  options: BatchRunnerOptions = {},
): BatchRunner {
  const model = options.model ?? createModelForSelection(config.game);
  const streamIndex = options.streamIndex ?? 0;
  const recordTimelines = options.recordTimelines ?? true;
  const trackAuditCounts = options.trackAuditCounts ?? false;
  const declaredMultipliers = options.declaredMultipliers;

  const rng = createRng(config.seed, streamIndex);
  const dist = model.distribution();
  const multipliers: Record<string, MultiplierX100> = {};
  const outcomeCounts: Record<string, number> = {};
  for (const entry of dist) {
    multipliers[entry.outcome] = entry.multiplier;
    outcomeCounts[entry.outcome] = 0;
  }

  const auditCounts: Record<string, number> = {};
  if (trackAuditCounts) {
    for (const entry of model.auditDistribution()) {
      auditCounts[entry.key] = 0;
    }
  }

  const timelineSchedule = recordTimelines ? buildLinearSchedule(config.trials, 500) : [];
  const rtpSchedule = recordTimelines ? buildLogSchedule(config.trials, 200) : [];
  let timelineIdx = 0;
  let rtpTimelineIdx = 0;

  const timeline: TimelinePoint[] = [];
  const rtpTimeline: RtpTimelinePoint[] = [];

  const initialBalance = config.initialBalance;
  const wager = config.wager;
  const targetTrials = config.trials;
  const stop = config.stop;

  let balance = initialBalance;
  let peakBalance = initialBalance;
  let maxDrawdown = 0;
  let trialsRun = 0;
  let totalWagered = 0;
  let totalPaid = 0;
  let netWinTrials = 0;
  let breakEvenTrials = 0;
  let partialReturnTrials = 0;
  let totalLossTrials = 0;
  let payoutMismatches = 0;
  let stopReason: StopReason = 'trialsCompleted';
  let done = targetTrials <= 0;
  let finalized = false;

  function finalizeTimelines(): void {
    if (finalized) return;
    finalized = true;
    if (!recordTimelines || trialsRun <= 0) return;

    const lastTimeline = timeline[timeline.length - 1];
    if (!lastTimeline || lastTimeline.trial !== trialsRun) {
      timeline.push({ trial: trialsRun, balance });
    }
    const lastRtp = rtpTimeline[rtpTimeline.length - 1];
    if (!lastRtp || lastRtp.trial !== trialsRun) {
      rtpTimeline.push({ trial: trialsRun, observedRtp: totalPaid / totalWagered });
    }
  }

  if (done) {
    finalizeTimelines();
  }

  return {
    step(chunkSize: number): BatchStepResult {
      if (done) {
        return { done: true, trialsRun, totalTrials: targetTrials };
      }

      const limit = Math.min(targetTrials, trialsRun + Math.max(1, chunkSize));

      while (trialsRun < limit) {
        const beforeStop = checkBeforeTrial(balance, wager, stop);
        if (beforeStop !== null) {
          stopReason = beforeStop;
          done = true;
          break;
        }

        const detail = model.draw(rng);
        const outcome = model.classify(detail);
        const multiplier = multipliers[outcome] ?? 0;
        const payout = computePayout(wager, multiplier);

        if (declaredMultipliers !== undefined) {
          const declaredPayout = computePayout(wager, declaredMultipliers[outcome] ?? 0);
          if (payout !== declaredPayout) {
            payoutMismatches += 1;
          }
        }

        if (trackAuditCounts) {
          const key = model.auditKey(detail);
          auditCounts[key] = (auditCounts[key] ?? 0) + 1;
        }

        trialsRun += 1;
        totalWagered += wager;
        totalPaid += payout;
        balance = balance - wager + payout;

        if (balance > peakBalance) {
          peakBalance = balance;
        } else {
          const drawdown = peakBalance - balance;
          if (drawdown > maxDrawdown) {
            maxDrawdown = drawdown;
          }
        }

        if (payout > wager) {
          netWinTrials += 1;
        } else if (payout === wager) {
          breakEvenTrials += 1;
        } else if (payout > 0) {
          partialReturnTrials += 1;
        } else {
          totalLossTrials += 1;
        }

        outcomeCounts[outcome] = (outcomeCounts[outcome] ?? 0) + 1;

        if (recordTimelines) {
          if (timelineIdx < timelineSchedule.length && trialsRun === timelineSchedule[timelineIdx]) {
            timeline.push({ trial: trialsRun, balance });
            timelineIdx += 1;
          }
          if (rtpTimelineIdx < rtpSchedule.length && trialsRun === rtpSchedule[rtpTimelineIdx]) {
            rtpTimeline.push({ trial: trialsRun, observedRtp: totalPaid / totalWagered });
            rtpTimelineIdx += 1;
          }
        }

        const afterStop = checkAfterTrial(balance, initialBalance, stop);
        if (afterStop !== null) {
          stopReason = afterStop;
          done = true;
          break;
        }
      }

      if (trialsRun >= targetTrials) {
        done = true;
      }

      if (done) {
        finalizeTimelines();
      }

      return { done, trialsRun, totalTrials: targetTrials };
    },

    isDone(): boolean {
      return done;
    },

    getTrialsRun(): number {
      return trialsRun;
    },

    getSummary(): RunSummary {
      return {
        trials: trialsRun,
        totalWagered,
        totalPaid,
        net: totalPaid - totalWagered,
        finalBalance: balance,
        observedRtp: totalWagered > 0 ? totalPaid / totalWagered : null,
        outcomeCounts: { ...outcomeCounts },
        netWinTrials,
        breakEvenTrials,
        partialReturnTrials,
        totalLossTrials,
        maxDrawdown,
        payoutMismatches,
        stopReason,
        timeline: timeline.slice(),
        rtpTimeline: rtpTimeline.slice(),
      };
    },

    getAuditCounts(): Record<string, number> {
      return { ...auditCounts };
    },
  };
}

export function runBatch(config: ExperimentConfig, options?: BatchRunnerOptions): RunSummary {
  const runner = createBatchRunner(config, options);
  while (!runner.isDone()) {
    runner.step(config.trials > 0 ? config.trials : 1);
  }
  return runner.getSummary();
}

export interface TrialSession {
  nextTrial(): TrialResult | null;
  getBalance(): MinorUnits;
  getTrialsRun(): number;
  getStopReason(): StopReason | null;
  getSummary(): RunSummary;
  reset(): void;
}

export function createTrialSession(config: ExperimentConfig): TrialSession {
  const model = createModelForSelection(config.game);
  const dist = model.distribution();
  const multipliers: Record<string, MultiplierX100> = {};
  for (const entry of dist) {
    multipliers[entry.outcome] = entry.multiplier;
  }

  let rng = createRng(config.seed, 0);
  let balance = config.initialBalance;
  let peakBalance = config.initialBalance;
  let maxDrawdown = 0;
  let trialsRun = 0;
  let totalWagered = 0;
  let totalPaid = 0;
  let netWinTrials = 0;
  let breakEvenTrials = 0;
  let partialReturnTrials = 0;
  let totalLossTrials = 0;
  let outcomeCounts: Record<string, number> = {};
  let balanceHistory: MinorUnits[] = [];
  let cumulativePaidHistory: MinorUnits[] = [];
  let stopReason: StopReason | null = null;

  function initCounts(): void {
    outcomeCounts = {};
    for (const entry of dist) {
      outcomeCounts[entry.outcome] = 0;
    }
  }

  initCounts();

  return {
    nextTrial(): TrialResult | null {
      if (stopReason !== null) {
        return null;
      }

      const beforeStop = checkBeforeTrial(balance, config.wager, config.stop);
      if (beforeStop !== null) {
        stopReason = beforeStop;
        return null;
      }

      const balanceBefore = balance;
      const detail = model.draw(rng);
      const outcome = model.classify(detail);
      const multiplier = multipliers[outcome] ?? 0;
      const payout = computePayout(config.wager, multiplier);

      trialsRun += 1;
      totalWagered += config.wager;
      totalPaid += payout;
      balance = balanceBefore - config.wager + payout;

      if (balance > peakBalance) {
        peakBalance = balance;
      } else {
        const drawdown = peakBalance - balance;
        if (drawdown > maxDrawdown) {
          maxDrawdown = drawdown;
        }
      }

      if (payout > config.wager) {
        netWinTrials += 1;
      } else if (payout === config.wager) {
        breakEvenTrials += 1;
      } else if (payout > 0) {
        partialReturnTrials += 1;
      } else {
        totalLossTrials += 1;
      }

      outcomeCounts[outcome] = (outcomeCounts[outcome] ?? 0) + 1;
      balanceHistory.push(balance);
      cumulativePaidHistory.push(totalPaid);

      const afterStop = checkAfterTrial(balance, config.initialBalance, config.stop);
      if (afterStop !== null) {
        stopReason = afterStop;
      }

      return {
        index: trialsRun,
        outcome,
        detail,
        wager: config.wager,
        payout,
        balanceBefore,
        balanceAfter: balance,
      };
    },

    getBalance(): MinorUnits {
      return balance;
    },

    getTrialsRun(): number {
      return trialsRun;
    },

    getStopReason(): StopReason | null {
      return stopReason;
    },

    getSummary(): RunSummary {
      const timelineSchedule = buildLinearSchedule(trialsRun, 500);
      const rtpSchedule = buildLogSchedule(trialsRun, 200);

      const timeline: TimelinePoint[] = timelineSchedule.map((t) => ({
        trial: t,
        balance: balanceHistory[t - 1]!,
      }));

      const rtpTimeline: RtpTimelinePoint[] = rtpSchedule.map((t) => ({
        trial: t,
        observedRtp: cumulativePaidHistory[t - 1]! / (t * config.wager),
      }));

      return {
        trials: trialsRun,
        totalWagered,
        totalPaid,
        net: totalPaid - totalWagered,
        finalBalance: balance,
        observedRtp: totalWagered > 0 ? totalPaid / totalWagered : null,
        outcomeCounts: { ...outcomeCounts },
        netWinTrials,
        breakEvenTrials,
        partialReturnTrials,
        totalLossTrials,
        maxDrawdown,
        payoutMismatches: 0,
        stopReason: stopReason ?? 'trialsCompleted',
        timeline,
        rtpTimeline,
      };
    },

    reset(): void {
      rng = createRng(config.seed, 0);
      balance = config.initialBalance;
      peakBalance = config.initialBalance;
      maxDrawdown = 0;
      trialsRun = 0;
      totalWagered = 0;
      totalPaid = 0;
      netWinTrials = 0;
      breakEvenTrials = 0;
      partialReturnTrials = 0;
      totalLossTrials = 0;
      balanceHistory = [];
      cumulativePaidHistory = [];
      stopReason = null;
      initCounts();
    },
  };
}

export interface ComparisonArm {
  label: string;
  config: ExperimentConfig;
}

export interface ComparisonArmResult {
  label: string;
  config: ExperimentConfig;
  summary: RunSummary;
}

export interface ComparisonStepResult {
  done: boolean;
  trialsRun: number;
  totalTrials: number;
}

export interface ComparisonRunner {
  step(chunkSize: number): ComparisonStepResult;
  isDone(): boolean;
  getResults(): ComparisonArmResult[];
}

export function createComparisonRunner(arms: readonly ComparisonArm[]): ComparisonRunner {
  const runners = arms.map((arm) => ({
    label: arm.label,
    config: arm.config,
    runner: createBatchRunner(arm.config, { streamIndex: 0 }),
  }));
  const totalTrials = arms.reduce((sum, arm) => sum + arm.config.trials, 0);
  let activeIdx = 0;
  let completedTrialsBeforeActive = 0;

  return {
    step(chunkSize: number): ComparisonStepResult {
      let remaining = Math.max(1, chunkSize);
      while (activeIdx < runners.length && remaining > 0) {
        const current = runners[activeIdx]!;
        const before = current.runner.getTrialsRun();
        const res = current.runner.step(remaining);
        const progressed = res.trialsRun - before;
        remaining -= Math.max(1, progressed);
        if (res.done) {
          completedTrialsBeforeActive += current.config.trials;
          activeIdx += 1;
        }
      }

      const active = runners[activeIdx];
      const currentTrials = active ? active.runner.getTrialsRun() : 0;
      const done = activeIdx >= runners.length;

      return {
        done,
        trialsRun: done ? totalTrials : completedTrialsBeforeActive + currentTrials,
        totalTrials,
      };
    },

    isDone(): boolean {
      return activeIdx >= runners.length;
    },

    getResults(): ComparisonArmResult[] {
      return runners.map(({ label, config, runner }) => ({
        label,
        config,
        summary: runner.getSummary(),
      }));
    },
  };
}

export function runComparison(arms: readonly ComparisonArm[]): ComparisonArmResult[] {
  return arms.map((arm) => ({
    label: arm.label,
    config: arm.config,
    summary: runBatch(arm.config, { streamIndex: 0 }),
  }));
}

export interface PopulationStepResult {
  done: boolean;
  completedPlayers: number;
  totalPlayers: number;
  trialsRun: number;
  totalTrials: number;
}

export interface PopulationRunner {
  step(chunkTrials: number): PopulationStepResult;
  isDone(): boolean;
  getSummary(): PopulationSummary;
}

const SAMPLE_PATH_PLAYERS = 20;
const HISTOGRAM_BINS = 30;

export function createPopulationRunner(
  config: ExperimentConfig,
  players: number,
): PopulationRunner {
  const model = createModelForSelection(config.game);
  const dist = model.distribution();
  const multipliers: Record<string, MultiplierX100> = {};
  for (const entry of dist) {
    multipliers[entry.outcome] = entry.multiplier;
  }

  const sampleSchedule = buildLinearSchedule(config.trials, 100);
  const samplePaths: TimelinePoint[][] = [];
  const nets: number[] = [];

  const initialBalance = config.initialBalance;
  const wager = config.wager;
  const targetTrials = config.trials;
  const stop = config.stop;
  const totalTrials = players * targetTrials;

  let completedPlayers = 0;
  let aheadPlayers = 0;
  let evenPlayers = 0;
  let behindPlayers = 0;
  let depletedPlayers = 0;
  let houseProfit = 0;

  function runSinglePlayer(playerIndex: number): number {
    const rng = createRng(config.seed, playerIndex);
    const recordPath = playerIndex < SAMPLE_PATH_PLAYERS;
    const path: TimelinePoint[] = recordPath ? [] : [];
    let scheduleIdx = 0;

    let balance = initialBalance;
    let playerWagered = 0;
    let playerPaid = 0;
    let trialsRun = 0;

    while (trialsRun < targetTrials) {
      const beforeStop = checkBeforeTrial(balance, wager, stop);
      if (beforeStop !== null) {
        break;
      }

      const detail = model.draw(rng);
      const outcome = model.classify(detail);
      const payout = computePayout(wager, multipliers[outcome] ?? 0);

      trialsRun += 1;
      playerWagered += wager;
      playerPaid += payout;
      balance = balance - wager + payout;

      if (recordPath && scheduleIdx < sampleSchedule.length && trialsRun === sampleSchedule[scheduleIdx]) {
        path.push({ trial: trialsRun, balance });
        scheduleIdx += 1;
      }

      const afterStop = checkAfterTrial(balance, initialBalance, stop);
      if (afterStop !== null) {
        break;
      }
    }

    if (recordPath) {
      if (trialsRun > 0) {
        const last = path[path.length - 1];
        if (!last || last.trial !== trialsRun) {
          path.push({ trial: trialsRun, balance });
        }
      }
      samplePaths.push(path);
    }

    const net = balance - initialBalance;
    nets.push(net);

    if (balance > initialBalance) {
      aheadPlayers += 1;
    } else if (balance === initialBalance) {
      evenPlayers += 1;
    } else {
      behindPlayers += 1;
    }

    if (balance < wager) {
      depletedPlayers += 1;
    }

    houseProfit += playerWagered - playerPaid;
    return trialsRun;
  }

  return {
    step(chunkTrials: number): PopulationStepResult {
      let budget = Math.max(1, chunkTrials);
      while (completedPlayers < players && budget > 0) {
        const ran = runSinglePlayer(completedPlayers);
        completedPlayers += 1;
        budget -= Math.max(1, ran);
      }

      const done = completedPlayers >= players;
      return {
        done,
        completedPlayers,
        totalPlayers: players,
        trialsRun: completedPlayers * targetTrials,
        totalTrials,
      };
    },

    isDone(): boolean {
      return completedPlayers >= players;
    },

    getSummary(): PopulationSummary {
      const count = nets.length;
      if (count === 0) {
        return {
          players: 0,
          aheadPlayers: 0,
          evenPlayers: 0,
          behindPlayers: 0,
          depletedPlayers: 0,
          meanNet: 0,
          medianNet: 0,
          percentiles: { p5: 0, p25: 0, p50: 0, p75: 0, p95: 0 },
          houseProfit: 0,
          histogram: [],
          samplePaths: [],
        };
      }

      const sortedNets = nets.slice().sort((a, b) => a - b);
      let sumNet = 0;
      for (const n of sortedNets) {
        sumNet += n;
      }
      const meanNet = sumNet / count;

      const p5 = quantileSorted(sortedNets, 0.05);
      const p25 = quantileSorted(sortedNets, 0.25);
      const p50 = quantileSorted(sortedNets, 0.5);
      const p75 = quantileSorted(sortedNets, 0.75);
      const p95 = quantileSorted(sortedNets, 0.95);

      const minNet = sortedNets[0]!;
      const maxNet = sortedNets[count - 1]!;

      let histogram: { from: number; to: number; count: number }[];
      if (minNet === maxNet) {
        histogram = [{ from: minNet, to: maxNet, count }];
      } else {
        const binWidth = (maxNet - minNet) / HISTOGRAM_BINS;
        histogram = Array.from({ length: HISTOGRAM_BINS }, (_, idx) => ({
          from: minNet + idx * binWidth,
          to: idx === HISTOGRAM_BINS - 1 ? maxNet : minNet + (idx + 1) * binWidth,
          count: 0,
        }));
        for (const net of sortedNets) {
          const rawIdx = Math.floor((net - minNet) / binWidth);
          const binIdx = Math.max(0, Math.min(HISTOGRAM_BINS - 1, rawIdx));
          histogram[binIdx]!.count += 1;
        }
      }

      return {
        players: count,
        aheadPlayers,
        evenPlayers,
        behindPlayers,
        depletedPlayers,
        meanNet,
        medianNet: p50,
        percentiles: { p5, p25, p50, p75, p95 },
        houseProfit,
        histogram,
        samplePaths: samplePaths.map((path) => path.slice()),
      };
    },
  };
}

export function runPopulation(config: ExperimentConfig, players: number): PopulationSummary {
  const runner = createPopulationRunner(config, players);
  while (!runner.isDone()) {
    runner.step(Math.max(1, players * config.trials));
  }
  return runner.getSummary();
}
