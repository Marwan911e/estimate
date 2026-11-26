package com.idse.beta.interview.repository;

import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

/** One technology waiting after the current Drill (E15). Position 0 is the next one. */
@Entity
@Table(name = "drill_queue")
@IdClass(DrillQueueEntity.Key.class)
public class DrillQueueEntity {

    @Id
    @Column(name = "owner_id")
    private UUID ownerId;

    @Id
    @Column(name = "seq")
    private short position;

    @Column(nullable = false, length = 40)
    private String technology;

    protected DrillQueueEntity() {
        // for JPA
    }

    public DrillQueueEntity(UUID ownerId, int position, String technology) {
        this.ownerId = ownerId;
        this.position = (short) position;
        this.technology = technology;
    }

    public String getTechnology() {
        return technology;
    }

    /** The composite primary key (owner_id, seq). */
    public static class Key implements Serializable {

        private UUID ownerId;
        private short position;

        public Key() {
            // for JPA
        }

        @Override
        public boolean equals(Object o) {
            return o instanceof Key k && position == k.position && Objects.equals(ownerId, k.ownerId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(ownerId, position);
        }
    }
}
