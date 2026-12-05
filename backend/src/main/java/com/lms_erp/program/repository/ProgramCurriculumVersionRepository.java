package com.lms_erp.program.repository;

import com.lms_erp.program.entity.ProgramCurriculumVersion;
import com.lms_erp.program.enums.CurriculumVersionStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProgramCurriculumVersionRepository
        extends JpaRepository<ProgramCurriculumVersion, Long> {

    List<ProgramCurriculumVersion>
    findByProgramProgramIdOrderByVersionNumberDesc(
            Long programId
    );

    Optional<ProgramCurriculumVersion>
    findByProgramProgramIdAndVersionNumber(
            Long programId,
            Integer versionNumber
    );

    boolean existsByProgramProgramIdAndVersionNameIgnoreCase(Long programId, String versionName);

    boolean existsByProgramProgramIdAndVersionNameIgnoreCaseAndCurriculumVersionIdNot(Long programId, String versionName, Long curriculumVersionId);

    List<ProgramCurriculumVersion>
    findByProgramProgramIdAndStatusOrderByVersionNumberDesc(
            Long programId,
            CurriculumVersionStatus status
    );
}