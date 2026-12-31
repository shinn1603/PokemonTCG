package com.pokevault.modules.notification;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OtpCodeRepository extends JpaRepository<OtpCode, Long> {
    Optional<OtpCode> findFirstByEmailIgnoreCaseAndPurposeOrderByCreatedAtDesc(String email, String purpose);
    Optional<OtpCode> findFirstByEmailIgnoreCaseAndPurposeAndUsedFalseOrderByCreatedAtDesc(String email, String purpose);
    Optional<OtpCode> findFirstByEmailIgnoreCaseAndPurposeAndReferenceCodeAndUsedFalseOrderByCreatedAtDesc(
            String email, String purpose, String referenceCode);
    List<OtpCode> findByEmailIgnoreCaseAndPurposeAndUsedFalse(String email, String purpose);
}
