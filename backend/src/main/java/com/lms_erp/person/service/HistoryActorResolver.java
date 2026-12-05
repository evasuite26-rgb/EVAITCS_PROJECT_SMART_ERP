package com.lms_erp.person.service;

import com.lms_erp.person.entity.Person;
import com.lms_erp.user.entity.User;
import com.lms_erp.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

// Added by Shweta - 2026-10-30
@Component
@RequiredArgsConstructor
public class HistoryActorResolver {

    private final UserRepository userRepository;

    public Person requireCurrentPerson() {

        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {

            throw new IllegalStateException(
                    "Authenticated user required for history"
            );
        }

        String username = authentication.getName();

        User user = userRepository.findByUsername(username)
                .orElseThrow(() ->
                        new IllegalStateException(
                                "Authenticated user not found: " + username
                        )
                );

        if (user.getPerson() == null
                || user.getPerson().getPersonId() == null) {

            throw new IllegalStateException(
                    "Authenticated user has no linked person"
            );
        }

        return user.getPerson();
    }
}