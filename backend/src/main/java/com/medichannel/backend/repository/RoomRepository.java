package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Room;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.Optional;
import java.util.List;

public interface RoomRepository
        extends JpaRepository<Room, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Room> findOneByRoomId(Long roomId);

    boolean existsByRoomNumberIgnoreCase(
            String roomNumber);

    boolean existsByRoomNumberIgnoreCaseAndRoomIdNot(
            String roomNumber,
            Long roomId);

    Page<Room> findByRoomNumberContainingIgnoreCase(
            String roomNumber,
            Pageable pageable);

    Page<Room> findByActive(
            boolean active,
            Pageable pageable);

    Page<Room> findByRoomNumberContainingIgnoreCaseAndActive(
            String roomNumber,
            boolean active,
            Pageable pageable);

    List<Room> findByActiveTrueOrderByRoomNumberAsc();
}
