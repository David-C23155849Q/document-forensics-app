
"""
Anomaly detection for DocuSphere.

Uses Isolation Forest to identify unusual insertion events within
a submission. Results are descriptive indicators for lecturer review,
NOT probabilities of AI authorship or academic misconduct.
"""

from abc import ABC, abstractmethod

import numpy as np
from sklearn.ensemble import IsolationForest


class ForensicAnalyzer(ABC):
    @abstractmethod
    def analyze(self, features: dict) -> dict:
        """Return anomaly indicators and a heuristic review index."""
        raise NotImplementedError


class IsolationForestAnalyzer(ForensicAnalyzer):
    """
    Detect unusual insertion patterns within an individual submission.

    IMPORTANT:
    - The model uses the submission's own insertion history.
    - It is not trained to detect AI-generated writing.
    - The anomaly score is a heuristic review index, not a probability.
    """

    def __init__(self, contamination: float = 0.1, random_state: int = 42):
        self.contamination = contamination
        self.random_state = random_state

    def analyze(self, features: dict, insertion_sizes: list | None = None) -> dict:
        signals = []
        anomaly_score = 0.0

        insertion_sizes = insertion_sizes or []

        # Detect unusual insertion sizes.
        if len(insertion_sizes) >= 4:
            arr = np.array(insertion_sizes, dtype=float).reshape(-1, 1)

            model = IsolationForest(
                contamination=self.contamination,
                random_state=self.random_state,
            )

            model.fit(arr)

            predictions = model.predict(arr)

            median_size = float(np.median(arr))

            for size, prediction in zip(insertion_sizes, predictions):

                if prediction == -1:
                    # This is a review index, not a probability.
                    anomaly_score = max(anomaly_score, 0.75)

                    is_extreme = (
                        size >= 100
                        or (median_size > 0 and size >= median_size * 5)
                    )

                    signals.append({
                        "type": "large_insertion",
                        "severity": "high" if is_extreme else "medium",
                        "description": (
                            f"Insertion of {size} words was identified as unusual "
                            "relative to this submission's insertion history."
                        ),
                    })

        # Handle a large insertion when there is insufficient history
        # for Isolation Forest analysis.
        elif features.get("max_insertion_size", 0) >= 100:
            anomaly_score = max(anomaly_score, 0.60)

            signals.append({
                "type": "large_insertion",
                "severity": "medium",
                "description": (
                    "A large insertion was recorded. There is insufficient "
                    "insertion history for a reliable baseline comparison."
                ),
            })

        # Record extended inactivity without treating it as misconduct.
        if features.get("longest_inactivity_seconds", 0) >= 600:
            signals.append({
                "type": "extended_inactivity",
                "severity": "low",
                "description": (
                    "An extended inactivity period was recorded. "
                    "This is not necessarily unusual or evidence of misconduct."
                ),
            })

        # Identify submissions where large insertions account for
        # a substantial proportion of inserted words.
        if features.get("pct_words_from_large_insertions", 0) >= 0.5:
            anomaly_score = max(anomaly_score, 0.50)

            signals.append({
                "type": "insertion_dominant_writing",
                "severity": "medium",
                "description": (
                    "A large proportion of inserted words originated "
                    "from large insertion events."
                ),
            })

        return {
            "anomaly_score": round(anomaly_score, 2),
            "score_type": "heuristic_review_index",
            "signals": signals,
            "interpretation_warning": (
                "This score represents heuristic forensic review indicators. "
                "It is not a probability of AI authorship or academic misconduct. "
                "Indicators require human examination and contextual interpretation."
            ),
        }
