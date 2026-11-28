package com.example.safetyproject;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class SafetyprojectApplication {

	public static void main(String[] args) {
		SpringApplication.run(SafetyprojectApplication.class, args);
	}

}
