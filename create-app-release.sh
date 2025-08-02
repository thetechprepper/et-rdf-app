#/bin/bash
TAG="1.0.0"

APP="et-rdf-app"

echo "Creating tag: $TAG"
git tag -a ${TAG} -m "${APP} ${TAG} release"
if [ $? -eq 0 ]; then
  echo "Pushing tag: $TAG"
  git push origin ${TAG}
fi

