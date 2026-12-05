package com.lms_erp.student.seeder;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.lms_erp.student.dto.TechnicalQuestionSeed;
import com.lms_erp.student.entity.TechnicalQuestion;
import com.lms_erp.student.repository.TechnicalQuestionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.util.List;

@Component
@RequiredArgsConstructor
public class TechnicalQuestionSeeder implements ApplicationRunner {

    private final TechnicalQuestionRepository repository;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws Exception {

        if (repository.count() > 0) {
            return;
        }

        try (InputStream inputStream =
                     getClass()
                             .getClassLoader()
                             .getResourceAsStream(
                                     "assessment/technical-question-bank.json"
                             )) {

            if (inputStream == null) {
                throw new IllegalStateException(
                        "Technical question bank not found: assessment/technical-question-bank.json"
                );
            }

            List<TechnicalQuestionSeed> seeds =
                    objectMapper.readValue(
                            inputStream,
                            new TypeReference<List<TechnicalQuestionSeed>>() {}
                    );

            List<TechnicalQuestion> questions =
                    seeds.stream()
                            .map(this::toEntity)
                            .toList();

            repository.saveAll(questions);
        }
    }

    private TechnicalQuestion toEntity(
            TechnicalQuestionSeed seed
    ) {
        TechnicalQuestion question = new TechnicalQuestion();

        question.setArea(seed.area());
        question.setThread(seed.thread());
        question.setDifficulty(seed.difficulty());
        question.setQuestionText(seed.questionText());
        question.setModelAnswer(seed.modelAnswer());
        question.setActive(true);

        return question;
    }
}