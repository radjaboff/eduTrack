package com.edutrack;

import org.springframework.boot.SpringApplication;

public class TestEdutrackApplication {

    public static void main(String[] args) {
        SpringApplication.from(EdutrackApplication::main).with(TestcontainersConfiguration.class).run(args);
    }

}
