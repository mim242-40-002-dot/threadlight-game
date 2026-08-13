(() => {
  'use strict';

  let hasStarted = false;

  function boot() {
    const panel = document.querySelector('[data-ai-panel]');
    if (hasStarted || !panel || !window.ThreadlightGame) return;
    hasStarted = true;

  const profileElement = panel.querySelector('[data-ai-profile]');
  const confidenceElement = panel.querySelector('[data-ai-confidence]');
  const copyElement = panel.querySelector('[data-ai-copy]');
  const meterElement = panel.querySelector('[data-ai-meter]');
  const hintButton = panel.querySelector('[data-ai-hint]');
  const toggleButton = panel.querySelector('[data-ai-toggle]');

  const PROFILE_COPY = {
    guided: 'Shorter patterns and extra wildcards will help rebuild the thread.',
    balanced: 'The next weave will preserve a steady mix of planning and discovery.',
    expert: 'Longer patterns and fewer wildcards will reward careful route planning.',
  };

  let model = null;
  let enabled = true;
  let ready = false;

  function setPanel(profile, confidence, note) {
    profileElement.textContent = profile[0].toUpperCase() + profile.slice(1);
    confidenceElement.textContent = note || `${Math.round(confidence * 100)}% model confidence`;
    copyElement.textContent = PROFILE_COPY[profile];
    meterElement.style.width = `${Math.max(8, Math.round(confidence * 100))}%`;
    panel.dataset.profile = profile;
  }

  async function createModel() {
    if (!window.tf) throw new Error('TensorFlow.js unavailable');

    const trainingInputs = window.tf.tensor2d([
      [.18, .20, .10, .15], [.28, .35, .22, .20], [.38, .25, .35, .28], [.42, .45, .30, .36],
      [.52, .50, .48, .44], [.60, .62, .55, .58], [.67, .55, .62, .60], [.72, .68, .65, .70],
      [.78, .76, .80, .74], [.84, .82, .78, .86], [.90, .88, .92, .88], [.97, .92, .95, .96],
    ]);
    const labels = window.tf.tensor1d([0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2], 'int32');
    const trainingLabels = window.tf.oneHot(labels, 3);

    const neuralModel = window.tf.sequential();
    neuralModel.add(window.tf.layers.dense({
      inputShape: [4],
      units: 8,
      activation: 'relu',
      kernelInitializer: window.tf.initializers.glorotUniform({ seed: 17 }),
    }));
    neuralModel.add(window.tf.layers.dense({
      units: 3,
      activation: 'softmax',
      kernelInitializer: window.tf.initializers.glorotUniform({ seed: 29 }),
    }));
    neuralModel.compile({ optimizer: window.tf.train.adam(.035), loss: 'categoricalCrossentropy' });
    await neuralModel.fit(trainingInputs, trainingLabels, { epochs: 90, batchSize: 4, shuffle: false, verbose: 0 });

    trainingInputs.dispose();
    labels.dispose();
    trainingLabels.dispose();
    return neuralModel;
  }

  function normalizeMetrics(metrics) {
    const accuracy = Math.max(0, Math.min(1, metrics.accuracy));
    const pace = Math.max(0, Math.min(1, 1 - (metrics.duration / 150)));
    const recovery = Math.max(0, Math.min(1, 1 - (metrics.mistakes / 3)));
    const independence = Math.max(0, Math.min(1, 1 - ((metrics.undos + metrics.hints) / 4)));
    return [accuracy, pace, recovery, independence];
  }

  function heuristicPrediction(metrics) {
    const score = normalizeMetrics(metrics).reduce((sum, value) => sum + value, 0) / 4;
    if (score < .42) return { profile: 'guided', confidence: .62 };
    if (score > .76) return { profile: 'expert', confidence: .68 };
    return { profile: 'balanced', confidence: .64 };
  }

  function predict(metrics) {
    if (!model) return heuristicPrediction(metrics);
    return window.tf.tidy(() => {
      const input = window.tf.tensor2d([normalizeMetrics(metrics)]);
      const probabilities = Array.from(model.predict(input).dataSync());
      if (metrics.accuracy < .55 || metrics.mistakes >= 2) {
        return { profile: 'guided', confidence: Math.max(.76, probabilities[0]) };
      }
      if (metrics.accuracy > .9 && metrics.mistakes === 0 && metrics.undos === 0 && metrics.hints === 0) {
        return { profile: 'expert', confidence: Math.max(.74, probabilities[2]) };
      }
      const index = probabilities.indexOf(Math.max(...probabilities));
      return { profile: ['guided', 'balanced', 'expert'][index], confidence: probabilities[index] };
    });
  }

  window.addEventListener('threadlight:roundcomplete', (event) => {
    if (!enabled) return;
    const result = predict(event.detail);
    window.ThreadlightGame.setAIProfile(result.profile);
    setPanel(result.profile, result.confidence);
  });

  hintButton.addEventListener('click', () => {
    const result = window.ThreadlightGame.requestHint();
    if (!result.ok) copyElement.textContent = result.message;
  });

  toggleButton.addEventListener('click', () => {
    enabled = !enabled;
    toggleButton.setAttribute('aria-pressed', String(enabled));
    toggleButton.textContent = `AI guide: ${enabled ? 'on' : 'off'}`;
    hintButton.disabled = !enabled;
    window.ThreadlightGame.setAIProfile(enabled ? 'balanced' : 'balanced');
    if (enabled) {
      setPanel('balanced', ready ? .66 : .35, ready ? 'Ready · awaiting play signals' : 'Preparing local model…');
    } else {
      setPanel('balanced', .08, 'Paused · fixed Balanced mode');
      copyElement.textContent = 'The puzzle remains fully playable while the adaptive guide is paused.';
    }
  });

  setPanel('balanced', .25, 'Preparing local model…');
  createModel()
    .then((trainedModel) => {
      model = trainedModel;
      ready = true;
      setPanel('balanced', .66, 'Ready · awaiting play signals');
    })
    .catch(() => {
      ready = false;
      setPanel('balanced', .45, 'Lightweight adaptive fallback ready');
      copyElement.textContent = 'The neural library could not load, so a private lightweight estimator is active.';
    });

  }

  if (window.ThreadlightGame) boot();
  else window.addEventListener('threadlight:ready', boot, { once: true });
})();
