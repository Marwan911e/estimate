package com.idse.beta;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import com.tngtech.archunit.core.domain.Dependency;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchCondition;
import com.tngtech.archunit.lang.ArchRule;
import com.tngtech.archunit.lang.ConditionEvents;
import com.tngtech.archunit.lang.SimpleConditionEvent;

/**
 * The dependency rules of the backend, checked on every build.
 *
 * <p>Code is grouped by feature ({@code com.idse.beta.<feature>}), and inside a feature by layer:
 * {@code web} (controllers and record DTOs) → {@code service} (business logic, the feature's
 * public contract) → {@code repository} (JPA entities and repositories, private to the feature).
 * A feature may use another feature only through that feature's public service or contract,
 * never through its repository or its web layer.
 */
@AnalyzeClasses(packages = "com.idse.beta", importOptions = ImportOption.DoNotIncludeTests.class)
class ArchitectureTest {

    private static final String BASE = "com.idse.beta";
    /** com.idse.beta.<feature>[.<layer>]... */
    private static final Pattern FEATURE_PACKAGE = Pattern.compile(Pattern.quote(BASE) + "\\.([a-z0-9]+)(?:\\.([a-z0-9]+))?.*");
    /** Cross-cutting packages every feature may use. */
    private static final Set<String> SHARED = Set.of("config");

    // ---------- Layers: strict top-down flow web → service → repository ----------

    @ArchTest
    static final ArchRule serviceDoesNotDependOnWeb = noClasses()
            .that().resideInAPackage("..service..")
            .should().dependOnClassesThat().resideInAPackage("..web..")
            .because("the service layer must not know about HTTP or JSON records");

    @ArchTest
    static final ArchRule repositoryDoesNotDependOnUpperLayers = noClasses()
            .that().resideInAPackage("..repository..")
            .should().dependOnClassesThat().resideInAnyPackage("..service..", "..web..")
            .because("persistence is the lowest layer")
            .allowEmptyShould(true);

    @ArchTest
    static final ArchRule controllersLiveInWeb = classes()
            .that().areAnnotatedWith(org.springframework.web.bind.annotation.RestController.class)
            .should().resideInAPackage("..web..");

    // ---------- Feature boundaries ----------

    @ArchTest
    static final ArchRule repositoriesArePrivateToTheirFeature = classes()
            .should(onlyBeAccessedFromOwnService())
            .because("a repository is private persistence: other features and the web layer go through the service");

    @ArchTest
    static final ArchRule webUsesOnlyItsOwnFeature = classes()
            .that().resideInAPackage("..web..")
            .should(dependOnlyOnOwnFeature())
            .because("a controller talks to its own feature's service, never to another feature directly");

    @ArchTest
    static final ArchRule featuresHaveNoCycles = slices()
            .matching(BASE + ".(*)..")
            .should().beFreeOfCycles();

    // ---------- Conditions ----------

    /** Fails for any dependency on X.repository from outside X.service / X.repository. */
    private static ArchCondition<JavaClass> onlyBeAccessedFromOwnService() {
        return new ArchCondition<>("only access repositories of their own feature, from its service") {
            @Override
            public void check(JavaClass origin, ConditionEvents events) {
                for (Dependency dependency : origin.getDirectDependenciesFromSelf()) {
                    Matcher target = FEATURE_PACKAGE.matcher(dependency.getTargetClass().getPackageName());
                    if (!target.matches() || !"repository".equals(target.group(2))) {
                        continue;
                    }
                    Matcher source = FEATURE_PACKAGE.matcher(origin.getPackageName());
                    boolean allowed = source.matches()
                            && source.group(1).equals(target.group(1))
                            && Set.of("service", "repository").contains(source.group(2));
                    if (!allowed) {
                        events.add(SimpleConditionEvent.violated(dependency, dependency.getDescription()));
                    }
                }
            }
        };
    }

    /** Fails for any dependency from X.web on another feature (shared packages excepted). */
    private static ArchCondition<JavaClass> dependOnlyOnOwnFeature() {
        return new ArchCondition<>("depend only on their own feature") {
            @Override
            public void check(JavaClass origin, ConditionEvents events) {
                Matcher source = FEATURE_PACKAGE.matcher(origin.getPackageName());
                if (!source.matches()) {
                    return;
                }
                for (Dependency dependency : origin.getDirectDependenciesFromSelf()) {
                    Matcher target = FEATURE_PACKAGE.matcher(dependency.getTargetClass().getPackageName());
                    if (target.matches()
                            && !target.group(1).equals(source.group(1))
                            && !SHARED.contains(target.group(1))) {
                        events.add(SimpleConditionEvent.violated(dependency, dependency.getDescription()));
                    }
                }
            }
        };
    }
}
