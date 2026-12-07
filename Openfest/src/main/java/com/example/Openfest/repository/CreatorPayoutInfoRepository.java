package com.example.Openfest.repository;

import com.example.Openfest.entity.CreatorPayoutInfo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CreatorPayoutInfoRepository
        extends JpaRepository<CreatorPayoutInfo, Long> {

    Optional<CreatorPayoutInfo> findByCreatorId(Long creatorId);

    boolean existsByCreatorId(Long creatorId);
}