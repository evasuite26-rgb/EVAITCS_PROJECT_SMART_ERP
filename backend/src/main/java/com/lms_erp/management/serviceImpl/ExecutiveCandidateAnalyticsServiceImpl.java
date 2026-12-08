package com.lms_erp.management.serviceImpl;

import com.lms_erp.attendance.enums.AttendanceStatus;
import com.lms_erp.attendance.repository.StudentAttendanceRepository;
import com.lms_erp.batch.entity.Batch;
import com.lms_erp.batch.repository.BatchRepository;
import com.lms_erp.exception.HttpException;
import com.lms_erp.management.dto.analytics.ExecutiveCandidateAnalyticsResponse;
import com.lms_erp.management.dto.analytics.ExecutiveCandidateDailyActivityPoint;
import com.lms_erp.management.dto.analytics.ExecutiveCandidateLearningResponse;
import com.lms_erp.management.dto.analytics.ExecutiveCandidateLearningResponse.BatchPerformance;
import com.lms_erp.management.dto.analytics.ExecutiveCandidateLearningResponse.CandidatePerformance;
import com.lms_erp.management.dto.analytics.ExecutiveCandidateLearningResponse.PerformanceDistribution;
import com.lms_erp.management.service.ExecutiveCandidateAnalyticsService;
import com.lms_erp.management.service.ManagementWorkingDayService;
import com.lms_erp.management.service.ManagementWorkingPeriod;
import com.lms_erp.person.entity.Person;
import com.lms_erp.person.repository.PersonRepository;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.student.entity.StudentAssessment;
import com.lms_erp.student.entity.StudentAssessmentTopicResult;
import com.lms_erp.student.enums.StudentAssessmentStatus;
import com.lms_erp.student.repository.StudentApplicationRepository;
import com.lms_erp.student.repository.StudentApplicationStageHistoryRepository;
import com.lms_erp.student.repository.StudentAssessmentRepository;
import com.lms_erp.student.repository.StudentAssessmentTopicResultRepository;
import com.lms_erp.student.repository.StudentBatchRepository;
import com.lms_erp.student.repository.StudentBatchStageHistoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

// Added by Shweta - 2026-11-21
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ExecutiveCandidateAnalyticsServiceImpl
        implements ExecutiveCandidateAnalyticsService {

    private static final BigDecimal HUNDRED =
            new BigDecimal("100");

    private final StudentApplicationRepository applicationRepository;
    private final StudentApplicationStageHistoryRepository
            applicationHistoryRepository;
    private final StudentBatchRepository batchRepository;
    private final StudentBatchStageHistoryRepository batchHistoryRepository;
    private final StudentAssessmentRepository assessmentRepository;
    private final StudentAssessmentTopicResultRepository
            assessmentTopicResultRepository;
    private final StudentAttendanceRepository attendanceRepository;

    private final BatchRepository masterBatchRepository;
    private final PersonRepository personRepository;

    private final ManagementWorkingDayService workingDayService;
    private final CurrentUserService currentUserService;

    @Override
    // Changed by Srishti - 2026-12-08 - date range filter
    public ExecutiveCandidateAnalyticsResponse getCurrent15WorkingDayAnalytics(String range) {

        requireHrAccess();

        // Changed by Srishti - 2026-12-08 - period comes from the selected range
        ManagementWorkingPeriod period =
                workingDayService.resolvePeriod(range);

        Map<String, Long> applicationStages =
                toDistributionMap(
                        applicationRepository.getCandidateStageDistribution()
                );

        Map<String, Long> enrollmentStages =
                toDistributionMap(
                        batchRepository.getEnrollmentStageDistribution()
                );

        long totalAssessments = assessmentRepository.count();

        long completedAssessments =
                assessmentRepository.countByStatus(
                        StudentAssessmentStatus.COMPLETED
                );

        // Only company working days are counted (same rule as the
        // executive dashboard), so weekend/holiday records are ignored.
        long attendanceRecords = 0;
        long presentAttendance = 0;

        for (Object[] row :
                attendanceRepository.countByDateAndStatusBetween(
                        period.startDate(),
                        period.endDate()
                )) {

            LocalDate attendanceDate = (LocalDate) row[0];

            if (workingDayService.countWorkingDays(
                    attendanceDate, attendanceDate) == 0) {
                continue;
            }

            long count = ((Number) row[2]).longValue();

            attendanceRecords += count;

            if (row[1] == AttendanceStatus.PRESENT) {
                presentAttendance += count;
            }
        }

        LocalDateTime periodStart =
                period.startDate().atStartOfDay();

        LocalDateTime periodEnd =
                period.endDate().plusDays(1).atStartOfDay();

        long completedInPeriod =
                assessmentRepository
                        .countByCompletedAtGreaterThanEqualAndCompletedAtLessThan(
                                periodStart,
                                periodEnd
                        );

        BigDecimal averageAssessmentScore =
                calculateAverageAssessmentScore(
                        periodStart,
                        periodEnd
                );

        List<ExecutiveCandidateDailyActivityPoint> dailyActivity =
                period.startDate()
                        .datesUntil(period.endDate().plusDays(1))
                        .filter(date ->
                                workingDayService.countWorkingDays(
                                        date,
                                        date
                                ) > 0
                        )
                        .map(this::calculateDailyActivity)
                        .toList();

        return new ExecutiveCandidateAnalyticsResponse(
                period.startDate(),
                period.endDate(),
                dailyActivity.size(),
                applicationRepository.count(),
                applicationStages,
                batchRepository.count(),
                enrollmentStages,
                batchRepository.countActiveEnrollments(),
                batchRepository.countCompletedEnrollments(),
                batchRepository.countDroppedEnrollments(),
                totalAssessments,
                completedAssessments,
                completedInPeriod,
                percentage(completedAssessments, totalAssessments),
                averageAssessmentScore,
                attendanceRecords,
                presentAttendance,
                Math.max(0, attendanceRecords - presentAttendance),
                percentage(presentAttendance, attendanceRecords),
                dailyActivity
        );
    }

    // Added by Shweta - 2026-11-21
    @Override
    // Changed by Srishti - 2026-12-08 - date range filter
    public ExecutiveCandidateLearningResponse getLearningDashboard(String range) {

        requireHrAccess();

        // Changed by Srishti - 2026-12-08 - period comes from the selected range
        ManagementWorkingPeriod period =
                workingDayService.resolvePeriod(range);

        LocalDateTime from =
                period.startDate().atStartOfDay();

        LocalDateTime to =
                period.endDate().plusDays(1).atStartOfDay();

        List<StudentAssessment> completed =
                assessmentRepository
                        .findByCompletedAtGreaterThanEqualAndCompletedAtLessThanAndStatus(
                                from,
                                to,
                                StudentAssessmentStatus.COMPLETED
                        );

        long totalAssessments = assessmentRepository.count();
        long completedAssessments =
                assessmentRepository.countByStatus(
                        StudentAssessmentStatus.COMPLETED
                );

        if (completed.isEmpty()) {
            return new ExecutiveCandidateLearningResponse(
                    period.startDate(),
                    period.endDate(),
                    0,
                    totalAssessments,
                    0,
                    0,
                    null,
                    new PerformanceDistribution(0, 0, 0, 0, 0),
                    List.of(),
                    List.of()
            );
        }

        Map<Long, StudentAssessment> assessmentById =
                completed.stream().collect(
                        Collectors.toMap(
                                StudentAssessment::getStudentAssessmentId,
                                item -> item
                        )
                );

        List<Long> assessmentIds =
                new ArrayList<>(assessmentById.keySet());

        Map<CandidateKey, CandidateAccumulator> candidateMap =
                new LinkedHashMap<>();

        Map<Long, BatchAccumulator> batchMap =
                new LinkedHashMap<>();

        // Every completed assessment is counted exactly once.
        for (StudentAssessment assessment : completed) {

            CandidateKey key = new CandidateKey(
                    assessment.getBatchId(),
                    assessment.getStudentPersonId()
            );

            CandidateAccumulator candidate =
                    candidateMap.computeIfAbsent(
                            key,
                            ignored -> new CandidateAccumulator()
                    );

            candidate.assessmentIds.add(
                    assessment.getStudentAssessmentId()
            );

            batchMap.computeIfAbsent(
                    assessment.getBatchId(),
                    ignored -> new BatchAccumulator()
            ).assessmentCount++;
        }

        List<StudentAssessmentTopicResult> topicResults =
                assessmentTopicResultRepository
                        .findByStudentAssessmentIdIn(assessmentIds);

        // Score only recognized, actual assessment results.
        for (StudentAssessmentTopicResult result : topicResults) {

            StudentAssessment assessment =
                    assessmentById.get(
                            result.getStudentAssessmentId()
                    );

            if (assessment == null) {
                continue;
            }

            Integer score = scoreFor(
                    result.getPerformanceLevel()
            );

            if (score == null) {
                continue;
            }

            CandidateKey key = new CandidateKey(
                    assessment.getBatchId(),
                    assessment.getStudentPersonId()
            );

            CandidateAccumulator candidate =
                    candidateMap.get(key);

            candidate.scoreTotal =
                    candidate.scoreTotal.add(
                            BigDecimal.valueOf(score)
                    );

            candidate.scoredTopicCount++;
        }

        Set<Long> batchIds = batchMap.keySet();
        Set<Long> personIds = candidateMap.keySet()
                .stream()
                .map(CandidateKey::personId)
                .collect(Collectors.toSet());

        Map<Long, String> batchNames =
                new HashMap<>();

        for (Batch batch :
                masterBatchRepository.findAllById(batchIds)) {

            batchNames.put(
                    batch.getBatchId(),
                    batch.getBatchName()
            );
        }

        Map<Long, String> candidateNames =
                new HashMap<>();

        for (Person person :
                personRepository.findAllById(personIds)) {

            String name = String.join(
                    " ",
                    Arrays.asList(
                                    person.getFirstName(),
                                    person.getMiddleName(),
                                    person.getLastName()
                            ).stream()
                            .filter(Objects::nonNull)
                            .map(String::trim)
                            .filter(value -> !value.isBlank())
                            .toList()
            );

            candidateNames.put(person.getPersonId(), name);
        }

        Map<Long, List<CandidateAccumulator>> candidatesByBatch =
                new LinkedHashMap<>();

        for (Map.Entry<CandidateKey, CandidateAccumulator> entry
                : candidateMap.entrySet()) {

            candidatesByBatch
                    .computeIfAbsent(
                            entry.getKey().batchId(),
                            ignored -> new ArrayList<>()
                    )
                    .add(entry.getValue());
        }

        long excellent = 0;
        long good = 0;
        long average = 0;
        long poor = 0;
        long unscored = 0;

        BigDecimal organizationScoreTotal = BigDecimal.ZERO;
        long organizationScoredCandidates = 0;

        List<CandidatePerformance> candidateRows =
                new ArrayList<>();

        List<BatchPerformance> batchRows =
                new ArrayList<>();

        for (Map.Entry<CandidateKey, CandidateAccumulator> entry
                : candidateMap.entrySet()) {

            CandidateKey key = entry.getKey();
            CandidateAccumulator accumulator = entry.getValue();

            BigDecimal score = accumulator.averageScore();

            String category = categoryFor(score);

            switch (category) {
                case "EXCELLENT" -> excellent++;
                case "GOOD" -> good++;
                case "AVERAGE" -> average++;
                case "POOR" -> poor++;
                default -> unscored++;
            }

            if (score != null) {
                organizationScoreTotal =
                        organizationScoreTotal.add(score);
                organizationScoredCandidates++;
            }

            candidateRows.add(
                    new CandidatePerformance(
                            key.personId(),
                            candidateNames.getOrDefault(
                                    key.personId(),
                                    "Candidate"
                            ),
                            key.batchId(),
                            batchNames.getOrDefault(
                                    key.batchId(),
                                    "Batch"
                            ),
                            accumulator.assessmentIds.size(),
                            score,
                            category
                    )
            );
        }

        for (Map.Entry<Long, BatchAccumulator> entry
                : batchMap.entrySet()) {

            Long batchId = entry.getKey();

            List<CandidateAccumulator> batchCandidates =
                    candidatesByBatch.getOrDefault(
                            batchId,
                            List.of()
                    );

            long batchExcellent = 0;
            long batchGood = 0;
            long batchAverage = 0;
            long batchPoor = 0;
            long batchUnscored = 0;

            BigDecimal scoreTotal = BigDecimal.ZERO;
            long scoredCandidates = 0;

            for (CandidateAccumulator candidate : batchCandidates) {

                BigDecimal score = candidate.averageScore();

                switch (categoryFor(score)) {
                    case "EXCELLENT" -> batchExcellent++;
                    case "GOOD" -> batchGood++;
                    case "AVERAGE" -> batchAverage++;
                    case "POOR" -> batchPoor++;
                    default -> batchUnscored++;
                }

                if (score != null) {
                    scoreTotal = scoreTotal.add(score);
                    scoredCandidates++;
                }
            }

            BigDecimal batchScore =
                    scoredCandidates == 0
                            ? null
                            : divide(scoreTotal, scoredCandidates);

            batchRows.add(
                    new BatchPerformance(
                            batchId,
                            batchNames.getOrDefault(batchId, "Batch"),
                            entry.getValue().assessmentCount,
                            scoredCandidates,
                            batchScore,
                            new PerformanceDistribution(
                                    batchExcellent,
                                    batchGood,
                                    batchAverage,
                                    batchPoor,
                                    batchUnscored
                            )
                    )
            );
        }

        candidateRows.sort(
                Comparator.comparing(
                        CandidatePerformance::averageScoreOutOf10,
                        Comparator.nullsLast(
                                Comparator.reverseOrder()
                        )
                )
        );

        batchRows.sort(
                Comparator.comparing(
                        BatchPerformance::batchName,
                        String.CASE_INSENSITIVE_ORDER
                )
        );

        BigDecimal organizationAverage =
                organizationScoredCandidates == 0
                        ? null
                        : divide(
                        organizationScoreTotal,
                        organizationScoredCandidates
                );

        return new ExecutiveCandidateLearningResponse(
                period.startDate(),
                period.endDate(),
                batchRows.size(),
                totalAssessments,
                completed.size(),
                candidateRows.stream()
                        .filter(row ->
                                row.averageScoreOutOf10() != null
                        )
                        .count(),
                organizationAverage,
                new PerformanceDistribution(
                        excellent,
                        good,
                        average,
                        poor,
                        unscored
                ),
                batchRows,
                candidateRows
        );
    }

    private record CandidateKey(
            Long batchId,
            Long personId
    ) {}

    private static class CandidateAccumulator {

        private final Set<Long> assessmentIds =
                new HashSet<>();

        private BigDecimal scoreTotal =
                BigDecimal.ZERO;

        private long scoredTopicCount;

        private BigDecimal averageScore() {

            if (scoredTopicCount == 0) {
                return null;
            }

            return divide(
                    scoreTotal,
                    scoredTopicCount
            );
        }
    }

    private static class BatchAccumulator {
        private long assessmentCount;
    }

    private String categoryFor(BigDecimal score) {

        if (score == null) {
            return "UNSCORED";
        }

        if (score.compareTo(new BigDecimal("9")) >= 0) {
            return "EXCELLENT";
        }

        if (score.compareTo(new BigDecimal("7")) >= 0) {
            return "GOOD";
        }

        if (score.compareTo(new BigDecimal("5")) >= 0) {
            return "AVERAGE";
        }

        return "POOR";
    }

    // Added by Shweta - 2026-11-21
    private static BigDecimal divide(
            BigDecimal total,
            long count
    ) {

        if (total == null || count <= 0) {
            return null;
        }

        return total.divide(
                BigDecimal.valueOf(count),
                2,
                RoundingMode.HALF_UP
        );
    }
    private ExecutiveCandidateDailyActivityPoint calculateDailyActivity(
            LocalDate date
    ) {

        LocalDateTime start = date.atStartOfDay();
        LocalDateTime end = date.plusDays(1).atStartOfDay();

        long attendance =
                attendanceRepository.countByAttendanceDateBetween(
                        date,
                        date
                );

        long present =
                attendanceRepository
                        .countByAttendanceDateBetweenAndAttendanceStatus(
                                date,
                                date,
                                AttendanceStatus.PRESENT
                        );

        return new ExecutiveCandidateDailyActivityPoint(
                date,
                applicationRepository.countByAppliedDateBetween(date, date),
                applicationHistoryRepository
                        .countByChangedAtGreaterThanEqualAndChangedAtLessThan(
                                start, end
                        ),
                batchHistoryRepository
                        .countByChangedAtGreaterThanEqualAndChangedAtLessThan(
                                start, end
                        ),
                assessmentRepository
                        .countByCompletedAtGreaterThanEqualAndCompletedAtLessThan(
                                start, end
                        ),
                attendance,
                present
        );
    }

    private BigDecimal calculateAverageAssessmentScore(
            LocalDateTime from,
            LocalDateTime to
    ) {

        List<Object[]> rows =
                assessmentTopicResultRepository
                        .getAssessmentPerformanceLevelDistribution(
                                from, to
                        );

        long totalScoredTopics = 0;
        BigDecimal weightedScore = BigDecimal.ZERO;

        for (Object[] row : rows) {

            String level = row[0] == null
                    ? null
                    : row[0].toString();

            long count = ((Number) row[1]).longValue();

            Integer score = scoreFor(level);

            if (score == null || count <= 0) {
                continue;
            }

            totalScoredTopics += count;

            weightedScore = weightedScore.add(
                    BigDecimal.valueOf(score)
                            .multiply(BigDecimal.valueOf(count))
            );
        }

        if (totalScoredTopics == 0) {
            return null;
        }

        return divide(weightedScore, totalScoredTopics);
    }

    private Integer scoreFor(String performanceLevel) {

        if (performanceLevel == null) {
            return null;
        }

        return switch (performanceLevel.trim().toUpperCase(Locale.ROOT)) {
            case "FAIL", "POOR" -> 2;
            case "BEGINNER" -> 5;
            case "INTERMEDIATE" -> 7;
            case "ADVANCED" -> 10;
            default -> null;
        };
    }

    private Map<String, Long> toDistributionMap(
            List<Object[]> rows
    ) {

        Map<String, Long> result = new LinkedHashMap<>();

        for (Object[] row : rows) {

            if (row[0] == null || row[1] == null) {
                continue;
            }

            result.put(
                    row[0].toString(),
                    ((Number) row[1]).longValue()
            );
        }

        return result;
    }

    private BigDecimal percentage(
            long numerator,
            long denominator
    ) {

        if (denominator <= 0) {
            return null;
        }

        return BigDecimal.valueOf(numerator)
                .multiply(HUNDRED)
                .divide(
                        BigDecimal.valueOf(denominator),
                        2,
                        RoundingMode.HALF_UP
                );
    }

    // Added by Shweta - 2026-11-24
    // =====================================================
    // CANDIDATE REGISTER (paged, latest first)
    // Added by Shweta - 2026-11-25
    // =====================================================

    @Override
    public ExecutiveCandidateAnalyticsResponse.CandidatePage getCandidateList(
            String stage,
            int page,
            int size
    ) {

        requireHrAccess();

        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(size, 1), 50);

        String stageFilter =
                stage == null || stage.isBlank() ? null : stage.trim();

        org.springframework.data.domain.Page<
                com.lms_erp.student.entity.StudentApplication> result =
                applicationRepository.findForExecutiveCandidateList(
                        stageFilter,
                        org.springframework.data.domain.PageRequest
                                .of(safePage, safeSize)
                );

        List<ExecutiveCandidateAnalyticsResponse.CandidateRow> rows =
                result.getContent().stream()
                        .map(this::toCandidateRow)
                        .toList();

        return new ExecutiveCandidateAnalyticsResponse.CandidatePage(
                rows,
                safePage,
                safeSize,
                result.getTotalElements(),
                result.hasNext()
        );
    }

    private ExecutiveCandidateAnalyticsResponse.CandidateRow toCandidateRow(
            com.lms_erp.student.entity.StudentApplication application
    ) {

        com.lms_erp.student.entity.StudentBatch enrollment =
                batchRepository
                        .findTopByStudentApplicationPersonPersonIdOrderByAssignedDateDesc(
                                application.getPersonId()
                        )
                        .orElse(null);

        return new ExecutiveCandidateAnalyticsResponse.CandidateRow(
                application.getPersonId(),
                displayName(application.getPerson()),
                application.getApplicationStage() == null
                        ? null
                        : application.getApplicationStage()
                          .getApplicationStageName(),
                application.getAppliedDate(),
                application.getAdmissionDate(),
                application.getCounselor() == null
                        ? null
                        : displayName(application.getCounselor().getPerson()),
                enrollment == null || enrollment.getBatch() == null
                        ? null
                        : enrollment.getBatch().getBatchName(),
                enrollment == null
                        || enrollment.getApplicationStage() == null
                        ? null
                        : enrollment.getApplicationStage()
                          .getApplicationStageName(),
                enrollment == null ? null : enrollment.getAssignedDate()
        );
    }

    private String displayName(com.lms_erp.person.entity.Person person) {

        if (person == null) {
            return "Unnamed candidate";
        }

        String name = String.join(" ",
                java.util.stream.Stream.of(
                                person.getFirstName(),
                                person.getMiddleName(),
                                person.getLastName()
                        )
                        .filter(java.util.Objects::nonNull)
                        .map(String::trim)
                        .filter(value -> !value.isBlank())
                        .toList());

        return name.isBlank() ? "Unnamed candidate" : name;
    }

    private void requireHrAccess() {

        if (!currentUserService.hasRole("MANAGEMENT")
                && !currentUserService.hasAdminAccess()
                && !currentUserService.hasRole("SUPER_ADMIN")) {

            throw HttpException.forbidden(
                    "Only MANAGEMENT, ADMIN or SUPER_ADMIN can access candidate analytics."
            );
        }
    }
}