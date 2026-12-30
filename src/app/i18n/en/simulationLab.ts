import type { TranslationResources } from '../th';

export const simulationLab: TranslationResources['simulationLab'] = {
  batchSimulation: 'Batch simulation',
  chooseATrialCountToObserveLong:
    'Choose a trial count to observe long-run behavior. Completed runs are saved automatically to local history.',
  presetTrialCounts: 'Preset trial counts',
  startSimulation: 'Start simulation',
  openSavedReport: 'Open saved report',
  trial: 'Trial',
  credits: 'Credits',
  virtualBalance: 'Virtual balance',
  start: 'Start',
  virtualBalanceCredits: 'Virtual balance (credits)',
  startedAtAndEndedAtAfterTrials:
    'Started at {{initialBalance}} and ended at {{finalBalance}} after {{trials}} trials.',
  resultsAnalysis: 'Results & Analysis',
  runASingleTrialOrPressStart:
    'Press Start simulation to see the net result, the balance chart, and a comparison with the mathematical expectation.',
  experimentSummary: 'Experiment summary ({{modeLabel}})',
  virtualBalanceOverTrials: 'Virtual balance over trials',
  behindTheGameActualVsExpected: 'Behind the Game: Actual vs Expected',
  houseEdge: 'House edge ',
  expectedNet: 'Expected net',
  totalWageredHouseEdge: '-(Total wagered × House edge)',
  actualNet: 'Actual net',
  differenceVariance: 'Difference (variance)',
  overSmallSamplesVarianceCanPushActual:
    'Over small samples, variance can push actual results above or below expectation. As total trials and wagered credits grow, average returns move closer to the negative mathematical expectation.',
  exploreFullBehindTheGame: 'Explore full Behind the Game',
  slot: 'Slot',
  lottery: 'Lottery',
  trials: '{{value}} ({{trials}} trials)',
  setupSaved: 'Setup saved',
  couldNotSaveSetupCheckYourInputs: 'Could not save setup. Check your inputs.',
  experimentSetup: 'Experiment setup',
  switchGame: 'Switch game',
  initialVirtualBalanceCredits: 'Initial virtual balance (credits)',
  wagerPerTrialCredits: 'Wager per trial (credits)',
  rngSeed: 'RNG seed',
  randomize: 'Randomize',
  deterministicRngForReproducibleExperiments:
    'Deterministic RNG for reproducible experiments: the same seed repeats the same outcomes. Not cryptographically secure.',
  batchTrials: 'Batch trials',
  stopConditions: 'Stop conditions',
  stopWhenBalanceCannotCoverNextWager: 'Stop when balance cannot cover next wager',
  unlimitedCreditForMeasurementBalanceMayGo:
    'Unlimited credit, for measurement (balance may go below zero to measure long-run averages).',
  profitTargetCreditsOptional: 'Profit target (credits, optional)',
  none: 'None',
  lossLimitCreditsOptional: 'Loss limit (credits, optional)',
  hypotheticalScenarioNotBasedOnAReal: 'Hypothetical scenario. Not based on a real website.',
  assumptionsVirtualCreditsOnlyFixedPayTable:
    'Assumptions: Virtual credits only, fixed pay table and weights throughout the run, and independent trials.',
  hitFrequencyNetWinFrequency:
    'Hit frequency: {{hitFrequency}} · Net-win frequency: {{netWinFrequency}}',
  savedSetups: 'Saved setups',
  savedSetups2: 'Saved setups ({{modelSavedConfigsTotal}})',
  setupName: 'Setup name',
  nameThisSetup: 'Name this setup...',
  saveSetup: 'Save setup',
  browserStorageIsUnavailableSavedSetupsWill:
    'Browser storage is unavailable. Saved setups will not persist.',
  noSavedSetupsForThisGameYet: 'No saved setups for this game yet.',
  delete: 'Delete {{name}}',
  initialBalanceMustBeBetween1And: 'Initial balance must be between 1 and 1,000,000 credits.',
  wagerPerTrialMustBeAWhole: 'Wager per trial must be a whole number between 1 and 1,000 credits.',
  batchTrialsMustBeAWholeNumber: 'Batch trials must be a whole number between 1 and 1,000,000.',
  profitTargetMustBeGreaterThan0: 'Profit target must be greater than 0.',
  lossLimitMustBeGreaterThan0: 'Loss limit must be greater than 0.',
  enterAValidLotteryPickForThe:
    'Enter a valid lottery pick for the selected bet type (3 digits any order requires 3 distinct digits).',
  invalidSetupValues: 'Invalid setup values.',
  trials2: '{{scenarioId}} ({{trials}} trials)',
  batch: 'Batch',
  slotSimulationLab: 'Slot Simulation Lab',
  lotterySimulationLab: 'Lottery Simulation Lab',
  experimentWithVirtualCreditsCompareShort:
    'Experiment with virtual credits, compare short-term and long-term outcomes, and inspect the math behind the game.',
  sharedConfigurationLoadedReviewSettingsAnd:
    'Shared configuration loaded. Review settings and press Start to run.',
  dismissBanner: 'Dismiss banner',
  theSharedConfigurationLinkIsInvalidOr:
    'The shared configuration link is invalid or does not match this game. Default settings were loaded.',
  simulationModelNotFound: 'Simulation model not found',
  theSimulationLabCurrentlySupportsSlotAnd:
    'The Simulation Lab currently supports Slot and Lottery models. Choose a model below.',
  openSlotLab: 'Open Slot Lab',
  openLotteryLab: 'Open Lottery Lab',
  playRoundByRound: 'Play one round at a time instead',
};
