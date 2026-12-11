package dev.tinyurl.linkly.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/** Serves the lightweight browser client from the static resources directory. */
@Controller
public class HomeController {
  @GetMapping("/")
  public String home() {
    return "forward:/index.html";
  }
}
