import type { TranslationResources } from '../th';

export const fairnessLab: TranslationResources['fairnessLab'] = {
  pleaseCheckYourInputsInitialBalance1:
    'Please check your inputs (initial balance 1–1,000,000 credits, integer wager 1–1,000 credits, seed 1–64 characters).',
  fairnessLab: 'Fairness Lab',
  compareWhatAGameDeclaresWithLarge:
    'Compare what a game declares with large-sample observed outcomes to understand how statistical fairness checks work and where their limits lie.',
  hypotheticalScenarioNotBasedOnAReal: 'Hypothetical scenario. Not based on a real website.',
  everyScenarioUsesFixedTeachingRulesDefined:
    'Every scenario uses fixed teaching rules defined before the run and never adapts to user behavior.',
  loadedConfigurationFromSharedLinkPlease:
    'Loaded configuration from shared link. Please review the settings before starting.',
  theSimulationDoesNotStartAutomaticallyYou:
    'The simulation does not start automatically. You can review or adjust the setup and run when ready.',
  couldNotReadTheSharedLinkConfiguration:
    'Could not read the shared link configuration. Default settings are loaded instead.',
  fairnessExperimentSetup: 'Fairness experiment setup',
  chooseAHypotheticalScenario: 'Choose a hypothetical scenario',
  declared: 'Declared: {{declared}}',
  sampleSizeTrials: 'Sample size (trials)',
  defaultIs100000TrialsFewerThan:
    'Default is 100,000 trials. Fewer than 10,000 trials is classified as insufficient for statistical assessment.',
  wagerPerTrial: 'Wager per trial',
  initialVirtualBalance: 'Initial virtual balance',
  seedForReproducibility: 'Seed (for reproducibility)',
  generateRandomSeed: 'Generate random seed',
  random: 'Random',
  seededPrngIsForReproducibleExperimentsAnd:
    'Seeded PRNG is for reproducible experiments and is not cryptographically secure.',
  creditModeUnlimitedCreditForMeasurement: 'Credit mode: Unlimited credit, for measurement',
  fairnessRunsAlwaysCompleteAllSelected:
    'Fairness runs always complete all selected trials even if the virtual balance goes negative, preserving the full sample size.',
  declaredRtp: 'Declared RTP: ',
  startSimulation: 'Start simulation',
  declaredGame: 'Declared game',
  declaredRtp2: 'Declared RTP',
  houseEdge: 'House edge',
  stdDeviation: 'Std. deviation',
  mode: 'Mode',
  unlimitedCreditForMeasurement: 'Unlimited credit, for measurement',
  actualObservedResults: 'Actual observed results',
  doYouThinkThisGameMatchesIts: 'Do you think this game matches its declared odds?',
  chooseYourImpressionToOpenTheReveal:
    'Choose your impression to open the reveal and statistical breakdown. Your answer is not scored.',
  yes: 'Yes',
  no: 'No',
  cannotTell: 'Cannot tell',
  notEnoughTrialsToJudge: 'Not enough trials to judge',
  consistentWithTheDeclaredOdds: 'Consistent with the declared odds',
  unusualRepeatWithANewSeed: 'Unusual. Repeat with a new seed',
  doesNotMatchTheDeclaredOdds: 'Does not match the declared odds',
  paidDifferentlyFromTheDeclaredPayTable: 'Paid differently from the declared pay table',
  units: 'Units {{keyValue}}',
  declaredProbability: 'Declared probability (%)',
  observedFrequency: 'Observed frequency (%)',
  category: 'Category',
  declared2: 'Declared (%)',
  observed: 'Observed (%)',
  expectedCount: 'Expected count',
  observedCount: 'Observed count',
  hypotheticalScenarioReveal: 'Hypothetical Scenario Reveal',
  yourPreRevealImpressionNotScored: 'Your pre-reveal impression: {{value}} (not scored)',
  statisticalAssessmentStatus: 'Statistical assessment status',
  importantLimitation: 'Important limitation',
  aStatisticalDifferenceIsAReasonTo:
    'A statistical difference is a reason to investigate. It does not prove cheating. A matching result does not prove fairness.',
  anOutsiderSeesOnlyTheirOwnResults:
    'An outsider sees only their own results and could not run a test this large without heavy losses.',
  actualHiddenRulesBehindThisScenario: 'Actual hidden rules behind this scenario',
  declaredRtp3: 'Declared RTP',
  actualModelRtp: 'Actual model RTP',
  observedRtp: 'Observed RTP',
  declaredProbabilityVsObservedFrequency: 'Declared probability vs observed frequency',
  observedUnitsDigitFrequencies09Compared:
    'Observed units-digit frequencies (0–9) compared against the declared 10% uniform distribution.',
  observedSlotOutcomeFrequenciesCompared:
    'Observed slot outcome frequencies compared against declared probabilities.',
  categoryFrequencyComparisonTable: 'Category frequency comparison table',
  statisticalTestDetails: 'Statistical test details',
  chiSquaredStatistic: 'Chi-squared statistic (χ²)',
  degreesOfFreedomDf: 'Degrees of freedom (df)',
  chiSquaredPValue: 'Chi-squared p-value',
  rtpZScore: 'RTP z-score',
  rtpPValue: 'RTP p-value',
  payoutMismatches: 'Payout mismatches',
  chiSquaredTestCouldNotFormAt:
    'Chi-squared test could not form at least two bins with an expected count of 5 or more.',
  sampleSizeNeededToDetectAnRtp: 'Sample size needed to detect an RTP difference',
  thereIsNoDifferenceToDetect: 'There is no difference to detect',
  thisScenarioUsesTheExactDeclaredRules:
    'This scenario uses the exact declared rules (actual RTP equals declared RTP), so there is no difference to detect.',
  trialsNeeded: 'Trials needed',
  totalWagerCost: 'Total wager cost',
  expectedLoss: 'Expected loss',
  calculatedForSignificanceLevel0001With:
    'Calculated for significance level α = 0.001 with ~80% power. Even with a large hidden disadvantage, detecting it statistically requires heavy turnover and substantial expected loss.',
  sideBySideComparisonActualGameVs:
    'Side-by-side comparison: Actual game vs Fair control (same seed)',
  theControlRunsTheDeclaredGameWith:
    'The control runs the declared game ({{declared}}) with the same seed "{{seed}}" and trial count.',
  testedGameActualHiddenRules: 'Tested game (actual hidden rules)',
  controlDeclaredGameSameSeed: 'Control (declared game, same seed)',
};
