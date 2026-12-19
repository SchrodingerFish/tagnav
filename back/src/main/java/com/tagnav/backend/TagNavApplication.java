package com.tagnav.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TagNavApplication {

    public static void main(String[] args) {
        SpringApplication.run(TagNavApplication.class, args);
    }

}
