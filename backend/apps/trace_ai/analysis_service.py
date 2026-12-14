
from django.utils import timezone

from apps.trace_ai.evidence_service import TraceEvidenceService
from apps.trace_ai.findings_service import TraceFindingsService


class TraceAnalysisService:
    """
    Main orchestration service for TRACE AI.

    Coordinates:
        1. Forensic evidence retrieval
        2. Structured finding generation
        3. Analysis report construction

    This service does not independently determine academic misconduct.
    """

    def __init__(self, user, submission_id):
        self.user = user
        self.submission_id = submission_id

    def analyze(self):
        """
        Execute the TRACE AI evidence-analysis pipeline.
        """

        # Step 1: Retrieve authorized forensic evidence.
        evidence_service = TraceEvidenceService(
            user=self.user,
            submission_id=self.submission_id,
        )

        evidence_packet = evidence_service.build_evidence_packet()

        # Step 2: Generate evidence-based findings.
        findings_service = TraceFindingsService(
            evidence_packet=evidence_packet
        )

        findings_result = findings_service.generate_findings()

        # Step 3: Extract analysis metadata.
        events = (
            evidence_packet
            .get("recorded_evidence", {})
            .get("events", {})
        )

        sessions = (
            evidence_packet
            .get("recorded_evidence", {})
            .get("writing_sessions", [])
        )

        snapshots = (
            evidence_packet
            .get("recorded_evidence", {})
            .get("snapshots", {})
        )

        machine_learning = evidence_packet.get(
            "machine_learning", {}
        )

        findings = findings_result.get("findings", [])

        severity_counts = {
            "high": 0,
            "medium": 0,
            "low": 0,
            "unknown": 0,
        }

        for finding in findings:
            severity = finding.get("severity", "unknown")

            if severity not in severity_counts:
                severity = "unknown"

            severity_counts[severity] += 1

        # Step 4: Construct the final analysis report.
        return {
            "system": {
                "name": "TRACE AI",
                "product": "DocuSphere",
                "report_version": "1.0",
                "generated_at": timezone.now().isoformat(),
            },

            "submission": evidence_packet["submission"],

            "analysis_status": (
                "completed"
                if findings_result.get("available")
                else "evidence_retrieved_ml_unavailable"
            ),

            "summary": {
                "message": (
                    f"{len(findings)} forensic finding(s) "
                    "generated for lecturer review."
                    if findings_result.get("available")
                    else (
                        "Forensic evidence was retrieved, but "
                        "machine-learning analysis is unavailable."
                    )
                ),

                "finding_count": len(findings),

                "severity_counts": severity_counts,

                "machine_learning_available": (
                    machine_learning.get("available", False)
                ),

                "recorded_event_count": (
                    events.get("returned_count", 0)
                ),

                "writing_session_count": len(sessions),

                "snapshot_count": snapshots.get(
                    "total_snapshots", 0
                ),
            },

            "findings": findings,

            "evidence": evidence_packet,

            "assessment_notice": (
                "TRACE AI identifies and explains patterns in "
                "recorded document activity. Its findings are not "
                "proof of AI authorship, plagiarism, or academic "
                "misconduct. Final assessment requires lecturer "
                "review and appropriate contextual evidence."
            ),
        }
